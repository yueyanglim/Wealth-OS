from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


class Holding(Base):
    __tablename__ = "holdings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    ticker: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False, default="")
    exchange: Mapped[str] = mapped_column(String(5), nullable=False, default="US")  # US / MY
    broker: Mapped[str] = mapped_column(String(20), nullable=False, default="webull")  # webull / moomoo

    shares: Mapped[float] = mapped_column(Float, nullable=False)
    avg_buy_price_local: Mapped[float] = mapped_column(
        Float, nullable=False
    )  # USD for US stocks, MYR for MY stocks

    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=func.now(), onupdate=func.now(), nullable=False
    )

    transactions: Mapped[list[Transaction]] = relationship(
        "Transaction", back_populates="holding", cascade="all, delete-orphan"
    )


class Transaction(Base):
    __tablename__ = "transactions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    holding_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("holdings.id"), nullable=False, index=True
    )
    type: Mapped[str] = mapped_column(String(10), nullable=False)  # buy / sell

    shares: Mapped[float] = mapped_column(Float, nullable=False)
    price_local: Mapped[float] = mapped_column(Float, nullable=False)
    price_myr: Mapped[float] = mapped_column(Float, nullable=False)
    total_myr: Mapped[float] = mapped_column(Float, nullable=False)

    executed_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=func.now(), nullable=False
    )
    notes: Mapped[str | None] = mapped_column(String(500), nullable=True)

    holding: Mapped[Holding] = relationship("Holding", back_populates="transactions")
