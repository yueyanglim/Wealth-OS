from __future__ import annotations

import json
import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import desc
from sqlalchemy.orm import Session

from database import get_db
from models.scoring import ScoreSnapshot
from models.stock import Stock
from models.watchlist import WatchlistEntry
from services.data.yahoo_finance import get_stock_info

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/watchlist", tags=["watchlist"])


class AddWatchlistBody(BaseModel):
    ticker: str
    notes: Optional[str] = None


class RemoveWatchlistBody(BaseModel):
    reason: Optional[str] = None


def _enrich_entry(entry: WatchlistEntry, db: Session) -> dict[str, Any]:
    snap = (
        db.query(ScoreSnapshot)
        .filter(ScoreSnapshot.ticker == entry.ticker)
        .order_by(desc(ScoreSnapshot.scored_at))
        .first()
    )
    stock = db.query(Stock).filter(Stock.ticker == entry.ticker).first()
    return {
        "id": entry.id,
        "ticker": entry.ticker,
        "name": entry.name or (stock.name if stock else entry.ticker),
        "exchange": entry.exchange,
        "added_at": entry.added_at.isoformat(),
        "trigger_strategy": entry.trigger_strategy,
        "notes": entry.notes,
        "is_active": entry.is_active,
        "removed_at": entry.removed_at.isoformat() if entry.removed_at else None,
        "removed_reason": entry.removed_reason,
        "latest_score": snap.total_score if snap else None,
        "latest_probability": snap.probability if snap else None,
        "strategy_type": snap.strategy_type if snap else None,
        "status": snap.status if snap else None,
        "scored_at": snap.scored_at.isoformat() if snap else None,
    }


@router.get("")
async def get_watchlist(db: Session = Depends(get_db)) -> dict[str, Any]:
    """Return active watchlist entries with latest scores plus my holdings section."""
    from models.portfolio import Holding

    active_entries = (
        db.query(WatchlistEntry)
        .filter(WatchlistEntry.is_active == True)
        .order_by(desc(WatchlistEntry.added_at))
        .all()
    )

    enriched = [_enrich_entry(e, db) for e in active_entries]
    enriched.sort(
        key=lambda x: (x.get("latest_probability") or 0), reverse=True
    )

    # My holdings (active positions already watched)
    my_holdings = (
        db.query(Holding).filter(Holding.is_active == True).all()
    )
    my_holding_tickers = {h.ticker for h in my_holdings}
    holdings_section = [
        {
            "ticker": h.ticker,
            "name": h.name,
            "exchange": h.exchange,
            "broker": h.broker,
            "shares": h.shares,
        }
        for h in my_holdings
    ]

    return {
        "watchlist": enriched,
        "my_holdings": holdings_section,
        "watchlist_count": len(enriched),
    }


@router.post("")
async def add_to_watchlist(
    body: AddWatchlistBody, db: Session = Depends(get_db)
) -> dict[str, Any]:
    """Manually add a ticker to the watchlist."""
    ticker = body.ticker.upper()

    existing = (
        db.query(WatchlistEntry)
        .filter(WatchlistEntry.ticker == ticker, WatchlistEntry.is_active == True)
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=409, detail=f"{ticker} is already on the watchlist"
        )

    # Resolve name
    info = get_stock_info(ticker)
    name = (info.get("name") or ticker) if info else ticker
    exchange = "MY" if ticker.endswith(".KL") else "US"

    entry = WatchlistEntry(
        ticker=ticker,
        name=name,
        exchange=exchange,
        trigger_strategy="manual",
        notes=body.notes,
        is_active=True,
        added_at=datetime.now(timezone.utc),
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return _enrich_entry(entry, db)


@router.delete("/{ticker}")
async def remove_from_watchlist(
    ticker: str,
    body: RemoveWatchlistBody = RemoveWatchlistBody(),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Remove a ticker from the watchlist."""
    ticker = ticker.upper()
    entry = (
        db.query(WatchlistEntry)
        .filter(WatchlistEntry.ticker == ticker, WatchlistEntry.is_active == True)
        .first()
    )
    if not entry:
        raise HTTPException(
            status_code=404, detail=f"{ticker} not found on active watchlist"
        )

    entry.is_active = False
    entry.removed_at = datetime.now(timezone.utc)
    entry.removed_reason = body.reason or "Manually removed"
    db.commit()
    return {"ok": True, "ticker": ticker, "removed_at": entry.removed_at.isoformat()}


@router.get("/removed")
async def get_removed_entries(db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    """Return last 10 removed watchlist entries."""
    removed = (
        db.query(WatchlistEntry)
        .filter(WatchlistEntry.is_active == False, WatchlistEntry.removed_at != None)
        .order_by(desc(WatchlistEntry.removed_at))
        .limit(10)
        .all()
    )
    return [_enrich_entry(e, db) for e in removed]


@router.get("/stats")
async def get_watchlist_stats(db: Session = Depends(get_db)) -> dict[str, Any]:
    """Return watchlist statistics."""
    now = datetime.now(timezone.utc)
    week_ago = now - timedelta(days=7)

    active_count = (
        db.query(WatchlistEntry).filter(WatchlistEntry.is_active == True).count()
    )
    added_this_week = (
        db.query(WatchlistEntry)
        .filter(WatchlistEntry.added_at >= week_ago, WatchlistEntry.is_active == True)
        .count()
    )
    removed_this_week = (
        db.query(WatchlistEntry)
        .filter(
            WatchlistEntry.removed_at >= week_ago,
            WatchlistEntry.is_active == False,
        )
        .count()
    )

    # Highest scoring active watchlist entry
    active_tickers = [
        e.ticker
        for e in db.query(WatchlistEntry).filter(WatchlistEntry.is_active == True).all()
    ]
    highest_score = None
    highest_ticker = None
    for ticker in active_tickers:
        snap = (
            db.query(ScoreSnapshot)
            .filter(ScoreSnapshot.ticker == ticker)
            .order_by(desc(ScoreSnapshot.scored_at))
            .first()
        )
        if snap and (highest_score is None or snap.total_score > highest_score):
            highest_score = snap.total_score
            highest_ticker = ticker

    # Last scan time
    last_scan = db.query(ScoreSnapshot).order_by(desc(ScoreSnapshot.scored_at)).first()
    universe_last_scanned = last_scan.scored_at.isoformat() if last_scan else None

    return {
        "active_count": active_count,
        "added_this_week": added_this_week,
        "removed_this_week": removed_this_week,
        "highest_score": highest_score,
        "highest_score_ticker": highest_ticker,
        "universe_last_scanned": universe_last_scanned,
    }
