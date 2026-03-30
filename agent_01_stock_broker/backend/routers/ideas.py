from __future__ import annotations

import json
import logging
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import desc
from sqlalchemy.orm import Session

from database import get_db
from models.scoring import ScoreSnapshot
from models.stock import Stock

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ideas", tags=["ideas"])


def _snapshot_to_dict(snap: ScoreSnapshot, stock: Stock | None = None) -> dict[str, Any]:
    bullets: list[str] = []
    try:
        bullets = json.loads(snap.ai_bullets or "[]")
    except Exception:
        pass

    exchange = "MY" if snap.ticker.endswith(".KL") else "US"

    return {
        "id": snap.id,
        "ticker": snap.ticker,
        "name": stock.name if stock else snap.ticker,
        "exchange": exchange,
        "sector": stock.sector if stock else "",
        "strategy_type": snap.strategy_type,
        "fundamental_score": snap.fundamental_score,
        "technical_score": snap.technical_score,
        "strategy_score": snap.strategy_score,
        "ai_score": snap.ai_score,
        "total_score": snap.total_score,
        "probability": snap.probability,
        "expected_return_pct": snap.expected_return_pct,
        "expected_window_days": snap.expected_window_days,
        "ai_bullets": bullets,
        "status": snap.status,
        "scored_at": snap.scored_at.isoformat(),
    }


@router.get("")
async def list_ideas(
    exchange: Optional[str] = Query(default="all", pattern="^(US|MY|all)$"),
    strategy: Optional[str] = Query(default=None),
    min_probability: float = Query(default=0.0, ge=0.0, le=1.0),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    """List active and monitoring score snapshots, sorted by probability."""
    query = db.query(ScoreSnapshot).filter(
        ScoreSnapshot.status.in_(["active", "monitoring"]),
        ScoreSnapshot.probability >= min_probability,
    )

    if strategy:
        query = query.filter(ScoreSnapshot.strategy_type == strategy)

    # Get only the latest snapshot per ticker using a subquery approach
    all_snaps = query.order_by(desc(ScoreSnapshot.scored_at)).all()

    # Deduplicate: keep only the latest per ticker
    seen: set[str] = set()
    unique_snaps: list[ScoreSnapshot] = []
    for snap in all_snaps:
        if snap.ticker not in seen:
            seen.add(snap.ticker)
            unique_snaps.append(snap)

    # Filter by exchange
    if exchange and exchange != "all":
        unique_snaps = [
            s for s in unique_snaps
            if (s.ticker.endswith(".KL") and exchange == "MY")
            or (not s.ticker.endswith(".KL") and exchange == "US")
        ]

    # Sort by probability descending
    unique_snaps.sort(key=lambda s: s.probability, reverse=True)

    # Enrich with stock info
    results = []
    for snap in unique_snaps:
        stock = db.query(Stock).filter(Stock.ticker == snap.ticker).first()
        results.append(_snapshot_to_dict(snap, stock))

    return results


@router.get("/{ticker}")
async def get_idea_detail(
    ticker: str, db: Session = Depends(get_db)
) -> dict[str, Any]:
    """Return full idea detail for a single stock (latest snapshot)."""
    ticker = ticker.upper()
    snap = (
        db.query(ScoreSnapshot)
        .filter(ScoreSnapshot.ticker == ticker)
        .order_by(desc(ScoreSnapshot.scored_at))
        .first()
    )
    if snap is None:
        raise HTTPException(
            status_code=404,
            detail=f"No score data found for {ticker}. Run universe scoring first.",
        )

    stock = db.query(Stock).filter(Stock.ticker == ticker).first()

    # Collect all snapshots for this ticker (history)
    history = (
        db.query(ScoreSnapshot)
        .filter(ScoreSnapshot.ticker == ticker)
        .order_by(desc(ScoreSnapshot.scored_at))
        .limit(30)
        .all()
    )

    detail = _snapshot_to_dict(snap, stock)
    detail["score_history"] = [
        {
            "scored_at": s.scored_at.isoformat(),
            "total_score": s.total_score,
            "probability": s.probability,
        }
        for s in history
    ]
    return detail
