from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, DateTime, Float, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class UserProfile(Base):
    __tablename__ = "user_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=func.now(), onupdate=func.now(), nullable=False
    )

    # Financial goals
    target_amount_usd: Mapped[float] = mapped_column(Float, default=500000.0)
    current_portfolio_estimate: Mapped[float] = mapped_column(Float, default=0.0)
    monthly_investment_myr: Mapped[float] = mapped_column(Float, default=0.0)
    target_year: Mapped[int | None] = mapped_column(Integer, nullable=True)

    # Risk & broker preferences
    risk_level: Mapped[str] = mapped_column(
        String(20), default="balanced"
    )  # conservative / balanced / aggressive
    broker_webull: Mapped[bool] = mapped_column(Boolean, default=True)
    broker_moomoo: Mapped[bool] = mapped_column(Boolean, default=True)
    w8ben_confirmed: Mapped[str] = mapped_column(
        String(10), default="not_sure"
    )  # yes / no / not_sure
    currency_preference: Mapped[str] = mapped_column(
        String(5), default="myr"
    )  # myr / usd / both

    # Investment preferences (stored as JSON strings)
    sectors_preferred: Mapped[str | None] = mapped_column(String(500), nullable=True)
    stock_types_preferred: Mapped[str | None] = mapped_column(
        String(500), nullable=True
    )
    sectors_avoided: Mapped[str | None] = mapped_column(String(500), nullable=True)

    # Notifications
    notifications_enabled: Mapped[bool] = mapped_column(Boolean, default=True)

    # Setup wizard state
    setup_completed: Mapped[bool] = mapped_column(Boolean, default=False)
    setup_step: Mapped[int] = mapped_column(Integer, default=1)
