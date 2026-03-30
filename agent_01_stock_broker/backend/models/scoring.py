from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, Float, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class ScoreSnapshot(Base):
    __tablename__ = "score_snapshots"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    ticker: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    scored_at: Mapped[datetime] = mapped_column(
        DateTime, default=func.now(), nullable=False
    )

    # Four pillars (0-10)
    fundamental_score: Mapped[float] = mapped_column(Float, default=5.0)
    strategy_score: Mapped[float] = mapped_column(Float, default=5.0)
    technical_score: Mapped[float] = mapped_column(Float, default=5.0)
    ai_score: Mapped[float] = mapped_column(Float, default=5.0)

    # Composite
    total_score: Mapped[float] = mapped_column(Float, default=5.0)
    probability: Mapped[float] = mapped_column(Float, default=0.5)

    # Strategy context
    strategy_type: Mapped[str] = mapped_column(
        String(50), nullable=False, default="value_investing"
    )  # buy_the_dip / momentum / dividend_capture / value_investing
    expected_return_pct: Mapped[float] = mapped_column(Float, default=0.0)
    expected_window_days: Mapped[int] = mapped_column(Integer, default=90)

    # AI-generated bullets (JSON list stored as string)
    ai_bullets: Mapped[str | None] = mapped_column(String(2000), nullable=True)

    # Status
    status: Mapped[str] = mapped_column(
        String(20), default="monitoring"
    )  # active / monitoring / inactive
