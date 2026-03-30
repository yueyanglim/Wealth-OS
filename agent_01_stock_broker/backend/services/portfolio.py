from __future__ import annotations

import json
import logging
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import desc
from sqlalchemy.orm import Session

from models.dividend import DividendEvent
from models.portfolio import Holding
from models.scoring import ScoreSnapshot
from services.data.yahoo_finance import get_price, get_stock_info, get_usd_myr_rate

logger = logging.getLogger(__name__)


def _score_to_status_label(score: float | None) -> str:
    if score is None:
        return "No Data"
    if score >= 7.0:
        return "Hold with Confidence"
    if score >= 4.0:
        return "Monitor"
    return "Review"


def _get_latest_score(db: Session, ticker: str) -> ScoreSnapshot | None:
    return (
        db.query(ScoreSnapshot)
        .filter(ScoreSnapshot.ticker == ticker)
        .order_by(desc(ScoreSnapshot.scored_at))
        .first()
    )


def _get_next_ex_date(db: Session, ticker: str):
    """Return nearest future DividendEvent for ticker, or None."""
    today = datetime.now(timezone.utc).date()
    return (
        db.query(DividendEvent)
        .filter(DividendEvent.ticker == ticker, DividendEvent.ex_date >= today)
        .order_by(DividendEvent.ex_date)
        .first()
    )


def get_holdings_with_calculations(db: Session) -> list[dict[str, Any]]:
    """Return all active holdings enriched with current prices and calculations."""
    holdings = db.query(Holding).filter(Holding.is_active == True).all()
    usd_myr_rate = get_usd_myr_rate()
    results: list[dict[str, Any]] = []

    for holding in holdings:
        try:
            # Fetch current price
            price_data = get_price(holding.ticker)
            if price_data:
                current_price_local = price_data["price"]
            else:
                # Fall back to avg_buy_price so we don't crash
                current_price_local = holding.avg_buy_price_local
                logger.warning("No current price for %s, using avg_buy_price", holding.ticker)

            # Convert to MYR
            if holding.exchange == "US":
                current_price_myr = current_price_local * usd_myr_rate
                avg_buy_price_myr = holding.avg_buy_price_local * usd_myr_rate
            else:
                current_price_myr = current_price_local
                avg_buy_price_myr = holding.avg_buy_price_local

            current_value_local = current_price_local * holding.shares
            current_value_myr = current_price_myr * holding.shares
            cost_basis_myr = avg_buy_price_myr * holding.shares

            gain_loss_myr = current_value_myr - cost_basis_myr
            gain_loss_pct = (
                (gain_loss_myr / cost_basis_myr * 100) if cost_basis_myr > 0 else 0.0
            )

            # Dividend yield on cost
            info = get_stock_info(holding.ticker)
            div_yield = None
            yield_on_cost = None
            if info:
                raw_yield = info.get("dividend_yield")
                if raw_yield is not None:
                    div_yield = raw_yield * 100 if raw_yield < 1 else raw_yield
                    # Yield on cost = (annual_dividend_per_share / avg_buy_price) * 100
                    annual_div_local = current_price_local * (div_yield / 100)
                    if holding.avg_buy_price_local > 0:
                        yield_on_cost = round(
                            annual_div_local / holding.avg_buy_price_local * 100, 2
                        )

            # Latest score
            snapshot = _get_latest_score(db, holding.ticker)
            latest_score = snapshot.total_score if snapshot else None
            latest_probability = snapshot.probability if snapshot else None
            strategy_type = snapshot.strategy_type if snapshot else None
            ai_bullets: list[str] = []
            if snapshot and snapshot.ai_bullets:
                try:
                    ai_bullets = json.loads(snapshot.ai_bullets)
                except Exception:
                    pass

            # Next ex-date
            next_div_event = _get_next_ex_date(db, holding.ticker)
            next_ex_date = next_div_event.ex_date.isoformat() if next_div_event else None
            next_div_amount_myr = next_div_event.amount_myr if next_div_event else None

            results.append(
                {
                    "id": holding.id,
                    "ticker": holding.ticker,
                    "name": holding.name,
                    "exchange": holding.exchange,
                    "broker": holding.broker,
                    "shares": holding.shares,
                    "avg_buy_price_local": holding.avg_buy_price_local,
                    "avg_buy_price_myr": round(avg_buy_price_myr, 4),
                    "current_price_local": round(current_price_local, 4),
                    "current_price_myr": round(current_price_myr, 4),
                    "current_value_local": round(current_value_local, 2),
                    "current_value_myr": round(current_value_myr, 2),
                    "cost_basis_myr": round(cost_basis_myr, 2),
                    "gain_loss_myr": round(gain_loss_myr, 2),
                    "gain_loss_pct": round(gain_loss_pct, 2),
                    "dividend_yield_pct": round(div_yield, 2) if div_yield else None,
                    "yield_on_cost": yield_on_cost,
                    "next_ex_date": next_ex_date,
                    "next_div_amount_myr": next_div_amount_myr,
                    "latest_score": latest_score,
                    "latest_probability": latest_probability,
                    "strategy_type": strategy_type,
                    "status_label": _score_to_status_label(latest_score),
                    "ai_bullets": ai_bullets[:3],
                    "is_active": holding.is_active,
                    "created_at": holding.created_at.isoformat(),
                    "updated_at": holding.updated_at.isoformat(),
                }
            )
        except Exception as exc:
            logger.error(
                "Error computing holding calculations for %s: %s",
                holding.ticker,
                exc,
            )
            continue

    return results


def get_portfolio_summary(db: Session) -> dict[str, Any]:
    """Return high-level portfolio summary metrics in MYR."""
    holdings_data = get_holdings_with_calculations(db)
    usd_myr_rate = get_usd_myr_rate()

    total_invested_myr = sum(h["cost_basis_myr"] for h in holdings_data)
    current_value_myr = sum(h["current_value_myr"] for h in holdings_data)
    total_return_myr = current_value_myr - total_invested_myr
    total_return_pct = (
        (total_return_myr / total_invested_myr * 100) if total_invested_myr > 0 else 0.0
    )

    # Annual dividend income estimate
    annual_dividend_income_myr = 0.0
    for h in holdings_data:
        if h.get("dividend_yield_pct") and h["dividend_yield_pct"] > 0:
            annual_div = h["current_value_myr"] * (h["dividend_yield_pct"] / 100)
            annual_dividend_income_myr += annual_div

    return {
        "total_invested_myr": round(total_invested_myr, 2),
        "current_value_myr": round(current_value_myr, 2),
        "total_return_myr": round(total_return_myr, 2),
        "total_return_pct": round(total_return_pct, 2),
        "annual_dividend_income_myr": round(annual_dividend_income_myr, 2),
        "usd_myr_rate": usd_myr_rate,
        "holdings_count": len(holdings_data),
    }
