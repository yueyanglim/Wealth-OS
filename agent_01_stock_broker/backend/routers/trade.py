from __future__ import annotations

import json
import logging
from datetime import datetime, timezone
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import desc
from sqlalchemy.orm import Session

from database import get_db
from models.portfolio import Holding, Transaction
from models.scoring import ScoreSnapshot
from models.user import UserProfile
from services.data.yahoo_finance import get_price, get_stock_info, get_usd_myr_rate
from services.portfolio import get_portfolio_summary

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/trade", tags=["trade"])

# Position size by risk level (% of total portfolio per trade)
POSITION_SIZE_PCT = {
    "conservative": 0.03,
    "balanced": 0.05,
    "aggressive": 0.08,
}


class ConfirmTradeBody(BaseModel):
    ticker: str
    shares: float = Field(..., gt=0)
    price_local: float = Field(..., gt=0)
    broker: str = Field(default="webull", pattern="^(webull|moomoo)$")
    executed_at: Optional[datetime] = None


def _broker_steps(
    ticker: str,
    broker: str,
    order_type: str,
    suggested_price: float,
    suggested_qty: float,
    exchange: str,
) -> list[str]:
    """Return human-readable broker instructions for the given trade."""
    currency = "MYR" if exchange == "MY" else "USD"
    steps: list[str] = []

    if broker == "webull":
        steps = [
            f"Open Webull app and tap 'Trade'",
            f"Search for '{ticker}' in the search bar",
            f"Tap 'Buy' on the stock detail page",
            f"Set Order Type: {order_type}",
            f"Set Quantity: {suggested_qty:.0f} shares",
            f"Set Price: {currency} {suggested_price:.4f} ({'limit order' if order_type == 'LIMIT' else 'market order'})",
            f"Review the order summary and tap 'Submit Order'",
            f"Confirm with your Webull PIN or biometric",
        ]
    elif broker == "moomoo":
        steps = [
            f"Open moomoo (Futu) app and tap 'Trade'",
            f"Search for '{ticker}'",
            f"Tap 'Buy' on the stock detail page",
            f"Select Order Type: {order_type}",
            f"Enter Quantity: {suggested_qty:.0f} shares",
            f"Enter Price: {currency} {suggested_price:.4f}",
            f"Tap 'Buy' to preview the order",
            f"Confirm with your moomoo PIN or biometric",
        ]

    if exchange == "MY":
        steps.append("Note: Bursa Malaysia trades settle T+2 (two business days)")
    else:
        steps.append("Note: US market hours: 9:30 AM – 4:00 PM Eastern Time")

    return steps


@router.get("/pre-brief/{ticker}")
async def get_trade_pre_brief(
    ticker: str, db: Session = Depends(get_db)
) -> dict[str, Any]:
    """Return trade pre-brief: price, probability, position size, broker instructions."""
    ticker = ticker.upper()

    # Current price
    price_data = get_price(ticker)
    if price_data is None:
        raise HTTPException(
            status_code=404, detail=f"Could not fetch price for {ticker}"
        )
    current_price_local = price_data["price"]
    currency = price_data.get("currency", "USD")
    exchange = "MY" if ticker.endswith(".KL") else "US"

    # Latest score
    snap = (
        db.query(ScoreSnapshot)
        .filter(ScoreSnapshot.ticker == ticker)
        .order_by(desc(ScoreSnapshot.scored_at))
        .first()
    )

    # User profile for risk level
    user = db.query(UserProfile).first()
    risk_level = user.risk_level if user else "balanced"

    # Portfolio summary for position sizing
    portfolio_summary = get_portfolio_summary(db)
    portfolio_value_myr = portfolio_summary.get("current_value_myr", 10000.0)

    usd_myr_rate = get_usd_myr_rate()

    # Position size in MYR
    size_pct = POSITION_SIZE_PCT.get(risk_level, 0.05)
    position_size_myr = portfolio_value_myr * size_pct

    # Convert to local currency
    if exchange == "US":
        position_size_local = position_size_myr / usd_myr_rate
    else:
        position_size_local = position_size_myr

    # Suggested quantity (round down to whole shares)
    if current_price_local > 0:
        suggested_qty = max(1, int(position_size_local / current_price_local))
    else:
        suggested_qty = 1

    # Suggested price: slight discount from current for limit orders
    suggested_price = round(current_price_local * 0.995, 4)

    estimated_cost_local = suggested_qty * current_price_local
    estimated_cost_myr = (
        estimated_cost_local * usd_myr_rate if exchange == "US" else estimated_cost_local
    )

    # Broker from user preference
    broker = "webull"
    if user:
        if user.broker_webull:
            broker = "webull"
        elif user.broker_moomoo:
            broker = "moomoo"

    broker_steps = _broker_steps(
        ticker=ticker,
        broker=broker,
        order_type="LIMIT",
        suggested_price=suggested_price,
        suggested_qty=suggested_qty,
        exchange=exchange,
    )

    bullets: list[str] = []
    if snap and snap.ai_bullets:
        try:
            bullets = json.loads(snap.ai_bullets)
        except Exception:
            pass

    return {
        "ticker": ticker,
        "exchange": exchange,
        "currency": currency,
        "current_price_local": current_price_local,
        "current_price_myr": round(current_price_local * usd_myr_rate if exchange == "US" else current_price_local, 4),
        "probability": snap.probability if snap else None,
        "total_score": snap.total_score if snap else None,
        "strategy_type": snap.strategy_type if snap else None,
        "expected_return_pct": snap.expected_return_pct if snap else None,
        "ai_bullets": bullets[:3],
        "risk_level": risk_level,
        "position_size_pct": size_pct * 100,
        "position_size_myr": round(position_size_myr, 2),
        "suggested_quantity": suggested_qty,
        "suggested_price": suggested_price,
        "order_type": "LIMIT",
        "estimated_cost_local": round(estimated_cost_local, 2),
        "estimated_cost_myr": round(estimated_cost_myr, 2),
        "broker": broker,
        "broker_steps": broker_steps,
        "usd_myr_rate": usd_myr_rate,
    }


@router.post("/confirm")
async def confirm_trade(
    body: ConfirmTradeBody, db: Session = Depends(get_db)
) -> dict[str, Any]:
    """Confirm and log an executed trade. Creates/updates Holding and Transaction."""
    ticker = body.ticker.upper()
    exchange = "MY" if ticker.endswith(".KL") else "US"

    info = get_stock_info(ticker)
    name = (info.get("name") or ticker) if info else ticker

    usd_myr_rate = get_usd_myr_rate()
    price_myr = (
        body.price_local * usd_myr_rate if exchange == "US" else body.price_local
    )
    total_myr = body.shares * price_myr
    executed_at = body.executed_at or datetime.now(timezone.utc)

    # Find or create holding
    holding = (
        db.query(Holding)
        .filter(
            Holding.ticker == ticker,
            Holding.broker == body.broker,
            Holding.is_active == True,
        )
        .first()
    )

    if holding:
        # Update weighted average price
        total_shares = holding.shares + body.shares
        avg_price = (
            holding.shares * holding.avg_buy_price_local + body.shares * body.price_local
        ) / total_shares
        holding.shares = total_shares
        holding.avg_buy_price_local = avg_price
        holding.updated_at = datetime.now(timezone.utc)
        action = "updated"
    else:
        holding = Holding(
            ticker=ticker,
            name=name,
            exchange=exchange,
            broker=body.broker,
            shares=body.shares,
            avg_buy_price_local=body.price_local,
            is_active=True,
        )
        db.add(holding)
        db.flush()
        action = "created"

    # Log transaction
    txn = Transaction(
        holding_id=holding.id,
        type="buy",
        shares=body.shares,
        price_local=body.price_local,
        price_myr=price_myr,
        total_myr=total_myr,
        executed_at=executed_at,
    )
    db.add(txn)
    db.commit()
    db.refresh(holding)

    return {
        "ok": True,
        "ticker": ticker,
        "name": name,
        "exchange": exchange,
        "broker": body.broker,
        "shares": body.shares,
        "price_local": body.price_local,
        "price_myr": round(price_myr, 4),
        "total_myr": round(total_myr, 2),
        "holding_id": holding.id,
        "action": action,
        "executed_at": executed_at.isoformat(),
    }
