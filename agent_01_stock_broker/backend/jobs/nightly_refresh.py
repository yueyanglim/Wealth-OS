from __future__ import annotations

import json
import logging
from datetime import datetime, timedelta, timezone
from typing import Any

from sqlalchemy import desc
from sqlalchemy.orm import Session

from models.daily_brief import DailyBrief
from models.scoring import ScoreSnapshot
from models.stock import Stock
from models.watchlist import WatchlistEntry
from services.ai.brief_generator import generate_daily_brief
from services.data.yahoo_finance import get_price, get_usd_myr_rate
from services.portfolio import get_portfolio_summary
from services.scoring.engine import run_universe_scoring

logger = logging.getLogger(__name__)


def _build_alerts(db: Session, portfolio_summary: dict[str, Any]) -> list[dict[str, Any]]:
    """Build alert list from scoring and portfolio data."""
    alerts: list[dict[str, Any]] = []

    # Alert: stocks in holdings that dropped to "Review" status
    from models.portfolio import Holding

    active_holdings = db.query(Holding).filter(Holding.is_active == True).all()
    for holding in active_holdings:
        snapshot = (
            db.query(ScoreSnapshot)
            .filter(ScoreSnapshot.ticker == holding.ticker)
            .order_by(desc(ScoreSnapshot.scored_at))
            .first()
        )
        if snapshot and snapshot.total_score < 4.0:
            alerts.append(
                {
                    "type": "review",
                    "ticker": holding.ticker,
                    "message": f"{holding.ticker} score dropped to {snapshot.total_score:.1f}/10 — review position",
                    "severity": "warning",
                }
            )

    # Alert: new high-probability ideas (active, not in holdings)
    holding_tickers = {h.ticker for h in active_holdings}
    top_ideas = (
        db.query(ScoreSnapshot)
        .filter(ScoreSnapshot.status == "active", ScoreSnapshot.probability >= 0.65)
        .order_by(desc(ScoreSnapshot.probability))
        .limit(3)
        .all()
    )
    for idea in top_ideas:
        if idea.ticker not in holding_tickers:
            alerts.append(
                {
                    "type": "opportunity",
                    "ticker": idea.ticker,
                    "message": f"{idea.ticker} flagged as high-conviction {idea.strategy_type.replace('_', ' ')} idea ({idea.probability:.0%})",
                    "severity": "info",
                }
            )

    return alerts


def _get_top_idea(db: Session) -> ScoreSnapshot | None:
    """Return the highest-scoring active snapshot from the latest scan."""
    return (
        db.query(ScoreSnapshot)
        .filter(ScoreSnapshot.status == "active")
        .order_by(desc(ScoreSnapshot.probability), desc(ScoreSnapshot.total_score))
        .first()
    )


def _update_watchlist(db: Session) -> None:
    """Auto-add and auto-remove watchlist entries based on scores."""
    from models.portfolio import Holding

    logger.info("[nightly] Step 3: Updating watchlist ...")

    # Threshold for auto-add: probability >= 0.5
    ADD_THRESHOLD = 0.5
    # Threshold for auto-remove: probability < 0.3 for 3 consecutive snapshots
    REMOVE_THRESHOLD_COUNT = 3
    REMOVE_SCORE_THRESHOLD = 0.3

    # Get all tickers with recent scores
    cutoff = datetime.now(timezone.utc) - timedelta(days=1)
    recent_snapshots = (
        db.query(ScoreSnapshot)
        .filter(ScoreSnapshot.scored_at >= cutoff)
        .all()
    )

    existing_watchlist = {
        e.ticker: e
        for e in db.query(WatchlistEntry).filter(WatchlistEntry.is_active == True).all()
    }
    holding_tickers = {
        h.ticker
        for h in db.query(Holding).filter(Holding.is_active == True).all()
    }

    added = 0
    for snap in recent_snapshots:
        ticker = snap.ticker
        if ticker in existing_watchlist or ticker in holding_tickers:
            continue
        if snap.probability >= ADD_THRESHOLD:
            entry = WatchlistEntry(
                ticker=ticker,
                name=ticker,
                exchange="MY" if ticker.endswith(".KL") else "US",
                trigger_strategy=snap.strategy_type,
                notes=f"Auto-added: probability {snap.probability:.0%}",
                is_active=True,
            )
            db.add(entry)
            added += 1

    # Auto-remove: check if watchlist entries have 3 consecutive low scores
    removed = 0
    for ticker, entry in existing_watchlist.items():
        recent_low = (
            db.query(ScoreSnapshot)
            .filter(ScoreSnapshot.ticker == ticker)
            .order_by(desc(ScoreSnapshot.scored_at))
            .limit(REMOVE_THRESHOLD_COUNT)
            .all()
        )
        if len(recent_low) >= REMOVE_THRESHOLD_COUNT and all(
            s.probability < REMOVE_SCORE_THRESHOLD for s in recent_low
        ):
            entry.is_active = False
            entry.removed_at = datetime.now(timezone.utc)
            entry.removed_reason = (
                f"Auto-removed: probability below {REMOVE_SCORE_THRESHOLD:.0%} "
                f"for {REMOVE_THRESHOLD_COUNT} consecutive scans"
            )
            removed += 1

    db.commit()
    logger.info("[nightly] Watchlist: added %d, removed %d", added, removed)


def _update_stock_prices(db: Session) -> None:
    """Update last_price on all Stock records."""
    logger.info("[nightly] Step 5: Updating stock prices ...")
    stocks = db.query(Stock).filter(Stock.is_active == True).all()
    updated = 0
    for stock in stocks:
        price_data = get_price(stock.ticker)
        if price_data:
            stock.last_price = price_data["price"]
            stock.last_price_updated_at = datetime.now(timezone.utc)
            updated += 1
    db.commit()
    logger.info("[nightly] Updated prices for %d stocks", updated)


def run_nightly_refresh(db: Session) -> None:
    """Execute the full nightly refresh pipeline."""
    start_time = datetime.now(timezone.utc)
    logger.info("=" * 60)
    logger.info("[nightly] Starting nightly refresh at %s", start_time.isoformat())

    # Step 1: Refresh USD/MYR exchange rate
    logger.info("[nightly] Step 1: Refreshing USD/MYR exchange rate ...")
    try:
        rate = get_usd_myr_rate()
        logger.info("[nightly] USD/MYR rate: %.4f", rate)
    except Exception as exc:
        logger.error("[nightly] Step 1 failed: %s", exc)
        rate = 4.7  # fallback

    # Step 2: Run universe scoring
    logger.info("[nightly] Step 2: Running universe scoring ...")
    try:
        counts = run_universe_scoring(db)
        logger.info("[nightly] Universe scoring: %s", counts)
    except Exception as exc:
        logger.error("[nightly] Step 2 failed: %s", exc)

    # Step 3: Update watchlist
    try:
        _update_watchlist(db)
    except Exception as exc:
        logger.error("[nightly] Step 3 failed: %s", exc)

    # Step 4: Generate daily brief
    logger.info("[nightly] Step 4: Generating daily brief ...")
    try:
        portfolio_summary = get_portfolio_summary(db)
        alerts = _build_alerts(db, portfolio_summary)
        top_idea = _get_top_idea(db)
        brief_text = generate_daily_brief(top_idea, alerts, portfolio_summary)

        brief = DailyBrief(
            generated_at=datetime.now(timezone.utc),
            portfolio_value_myr=portfolio_summary.get("current_value_myr", 0.0),
            portfolio_change_myr=portfolio_summary.get("total_return_myr", 0.0),
            portfolio_change_pct=portfolio_summary.get("total_return_pct", 0.0),
            top_idea_ticker=top_idea.ticker if top_idea else None,
            alerts_json=json.dumps(alerts),
            brief_text=brief_text,
            data_verified_at=datetime.now(timezone.utc),
        )
        db.add(brief)
        db.commit()
        logger.info("[nightly] Daily brief saved (id=%d)", brief.id)
    except Exception as exc:
        logger.error("[nightly] Step 4 failed: %s", exc)

    # Step 5: Update stock prices
    try:
        _update_stock_prices(db)
    except Exception as exc:
        logger.error("[nightly] Step 5 failed: %s", exc)

    elapsed = (datetime.now(timezone.utc) - start_time).total_seconds()
    logger.info("[nightly] Nightly refresh complete in %.1fs", elapsed)
    logger.info("=" * 60)
