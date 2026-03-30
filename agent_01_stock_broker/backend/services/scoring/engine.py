from __future__ import annotations

import json
import logging
import time
from datetime import datetime, timezone

import pandas as pd
from sqlalchemy.orm import Session

from models.scoring import ScoreSnapshot
from services.data.yahoo_finance import (
    get_ex_date,
    get_ohlcv,
    get_stock_info,
)
from services.data.universe import get_full_universe
from services.scoring.ai_synthesis import score_ai_synthesis
from services.scoring.fundamental import score_fundamental
from services.scoring.strategy import score_strategy
from services.scoring.technical import score_technical

logger = logging.getLogger(__name__)


def _score_to_probability(score: float) -> float:
    """Map a 0-10 score to a 0-1 probability with slight uncertainty discount."""
    raw = score / 10.0
    # Apply a small uncertainty factor — mid scores get pulled toward 0.5
    uncertainty = 0.05
    adjusted = raw * (1 - uncertainty) + 0.5 * uncertainty
    return round(max(0.0, min(1.0, adjusted)), 4)


def _determine_status(probability: float) -> str:
    if probability >= 0.60:
        return "active"
    if probability >= 0.40:
        return "monitoring"
    return "inactive"


def score_stock(ticker: str, db: Session) -> ScoreSnapshot | None:
    """Score a single stock across all four pillars and persist to DB.

    Returns the saved ScoreSnapshot, or None if critical data is unavailable.
    """
    logger.info("Scoring %s ...", ticker)

    # --- Fetch data ---
    info = get_stock_info(ticker)
    if info is None:
        logger.warning("Skipping %s — no stock info available", ticker)
        return None

    ohlcv = get_ohlcv(ticker, period="1y")
    ex_date = get_ex_date(ticker)

    # --- Run pillars ---
    fundamental = score_fundamental(ticker, info)
    technical = score_technical(ticker, ohlcv) if ohlcv is not None else {
        "score": 5.0,
        "indicators": {},
        "reasoning": "No OHLCV data",
    }
    strategy = score_strategy(ticker, ohlcv if ohlcv is not None else pd.DataFrame(), info, ex_date)
    ai_synthesis = score_ai_synthesis(ticker, info, fundamental, technical, strategy)

    # --- Composite score (equal weight) ---
    f_s = fundamental["score"]
    t_s = technical["score"]
    st_s = strategy["score"]
    ai_s = ai_synthesis["score"]
    total_score = round((f_s + st_s + t_s + ai_s) / 4.0, 2)

    probability = _score_to_probability(total_score)
    status = _determine_status(probability)

    # --- Build snapshot ---
    snapshot = ScoreSnapshot(
        ticker=ticker,
        scored_at=datetime.now(timezone.utc),
        fundamental_score=f_s,
        strategy_score=st_s,
        technical_score=t_s,
        ai_score=ai_s,
        total_score=total_score,
        probability=probability,
        strategy_type=strategy.get("best_strategy", "value_investing"),
        expected_return_pct=strategy.get("expected_return_pct", 0.0),
        expected_window_days=strategy.get("expected_window_days", 90),
        ai_bullets=json.dumps(ai_synthesis.get("bullets", [])),
        status=status,
    )

    try:
        db.add(snapshot)
        db.commit()
        db.refresh(snapshot)
        logger.info(
            "Scored %s: total=%.2f probability=%.2f status=%s",
            ticker,
            total_score,
            probability,
            status,
        )
        return snapshot
    except Exception as exc:
        db.rollback()
        logger.error("Failed to save snapshot for %s: %s", ticker, exc)
        return None


def run_universe_scoring(
    db: Session, tickers: list[str] | None = None
) -> dict[str, int]:
    """Score all tickers in the universe (or a provided list).

    Sleeps 0.5s between calls to respect yfinance rate limits.
    Returns summary counts: {scored, skipped, errors}.
    """
    if tickers is None:
        tickers = get_full_universe()

    counts = {"scored": 0, "skipped": 0, "errors": 0}

    for i, ticker in enumerate(tickers):
        try:
            result = score_stock(ticker, db)
            if result is not None:
                counts["scored"] += 1
            else:
                counts["skipped"] += 1
        except Exception as exc:
            logger.error("Unexpected error scoring %s: %s", ticker, exc)
            counts["errors"] += 1

        # Rate-limit: sleep between calls (skip after last ticker)
        if i < len(tickers) - 1:
            time.sleep(0.5)

    logger.info(
        "Universe scoring complete: scored=%d skipped=%d errors=%d",
        counts["scored"],
        counts["skipped"],
        counts["errors"],
    )
    return counts
