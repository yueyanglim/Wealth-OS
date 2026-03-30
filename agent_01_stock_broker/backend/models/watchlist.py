from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, DateTime, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class WatchlistEntry(Base):
    __tablename__ = "watchlist_entries"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    ticker: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False, default="")
    exchange: Mapped[str] = mapped_column(String(5), nullable=False, default="US")

    added_at: Mapped[datetime] = mapped_column(
        DateTime, default=func.now(), nullable=False
    )
    trigger_strategy: Mapped[str] = mapped_column(String(50), nullable=False, default="manual")

    notes: Mapped[str | None] = mapped_column(String(500), nullable=True)

    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    removed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    removed_reason: Mapped[str | None] = mapped_column(String(200), nullable=True)
