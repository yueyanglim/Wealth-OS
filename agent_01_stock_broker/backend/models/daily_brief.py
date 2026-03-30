from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, Float, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class DailyBrief(Base):
    __tablename__ = "daily_briefs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    generated_at: Mapped[datetime] = mapped_column(
        DateTime, default=func.now(), nullable=False
    )

    portfolio_value_myr: Mapped[float] = mapped_column(Float, default=0.0)
    portfolio_change_myr: Mapped[float] = mapped_column(Float, default=0.0)
    portfolio_change_pct: Mapped[float] = mapped_column(Float, default=0.0)

    top_idea_ticker: Mapped[str | None] = mapped_column(String(20), nullable=True)

    # JSON list of alert dicts stored as string
    alerts_json: Mapped[str] = mapped_column(String(5000), default="[]")

    brief_text: Mapped[str | None] = mapped_column(String(5000), nullable=True)

    data_verified_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
