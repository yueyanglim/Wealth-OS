from __future__ import annotations

import json
import logging
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy import desc
from sqlalchemy.orm import Session

from database import get_db
from models.daily_brief import DailyBrief
from models.scoring import ScoreSnapshot
from services.ai.brief_generator import generate_daily_brief
from services.portfolio import get_holdings_with_calculations, get_portfolio_summary

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/home", tags=["home"])


def _generate_and_save_brief(db: Session) -> DailyBrief:
    """Generate a fresh DailyBrief and save to DB."""
    portfolio_summary = get_portfolio_summary(db)

    top_idea = (
        db.query(ScoreSnapshot)
        .filter(ScoreSnapshot.status == "active")
        .order_by(desc(ScoreSnapshot.probability))
        .first()
    )

    alerts: list[dict[str, Any]] = []
    # Add basic alerts from low-scoring holdings
    from models.portfolio import Holding
    active_holdings = db.query(Holding).filter(Holding.is_active == True).all()
    for holding in active_holdings:
        snap = (
            db.query(ScoreSnapshot)
            .filter(ScoreSnapshot.ticker == holding.ticker)
            .order_by(desc(ScoreSnapshot.scored_at))
            .first()
        )
        if snap and snap.total_score < 4.0:
            alerts.append({
                "type": "review",
                "ticker": holding.ticker,
                "message": f"{holding.ticker} score is {snap.total_score:.1f}/10 — consider reviewing",
                "severity": "warning",
            })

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
    db.refresh(brief)
    return brief


@router.get("/brief")
async def get_daily_brief(db: Session = Depends(get_db)) -> dict[str, Any]:
    """Return the latest DailyBrief, generating one if none exists today."""
    # Try to use today's brief
    latest_brief = (
        db.query(DailyBrief)
        .order_by(desc(DailyBrief.generated_at))
        .first()
    )

    if latest_brief is None:
        logger.info("No brief found — generating first brief")
        latest_brief = _generate_and_save_brief(db)

    # Parse alerts
    alerts: list[dict[str, Any]] = []
    try:
        alerts = json.loads(latest_brief.alerts_json or "[]")
    except Exception:
        pass

    # Top idea detail
    top_idea_detail: dict[str, Any] | None = None
    if latest_brief.top_idea_ticker:
        snap = (
            db.query(ScoreSnapshot)
            .filter(ScoreSnapshot.ticker == latest_brief.top_idea_ticker)
            .order_by(desc(ScoreSnapshot.scored_at))
            .first()
        )
        if snap:
            bullets: list[str] = []
            try:
                bullets = json.loads(snap.ai_bullets or "[]")
            except Exception:
                pass
            top_idea_detail = {
                "ticker": snap.ticker,
                "strategy_type": snap.strategy_type,
                "probability": snap.probability,
                "total_score": snap.total_score,
                "expected_return_pct": snap.expected_return_pct,
                "expected_window_days": snap.expected_window_days,
                "ai_bullets": bullets[:3],
                "status": snap.status,
            }

    # Holdings pulse (max 5, sorted by score desc)
    holdings_data = get_holdings_with_calculations(db)
    holdings_pulse = sorted(
        holdings_data,
        key=lambda h: (h.get("latest_score") or 0),
        reverse=True,
    )[:5]

    return {
        "portfolio_value_myr": latest_brief.portfolio_value_myr,
        "portfolio_change_myr": latest_brief.portfolio_change_myr,
        "portfolio_change_pct": latest_brief.portfolio_change_pct,
        "brief_text": latest_brief.brief_text,
        "alerts": alerts,
        "top_idea": top_idea_detail,
        "holdings_pulse": [
            {
                "ticker": h["ticker"],
                "name": h["name"],
                "exchange": h["exchange"],
                "gain_loss_pct": h["gain_loss_pct"],
                "gain_loss_myr": h["gain_loss_myr"],
                "latest_score": h.get("latest_score"),
                "status_label": h.get("status_label"),
                "current_value_myr": h["current_value_myr"],
            }
            for h in holdings_pulse
        ],
        "data_verified_at": (
            latest_brief.data_verified_at.isoformat()
            if latest_brief.data_verified_at
            else None
        ),
        "generated_at": latest_brief.generated_at.isoformat(),
    }
