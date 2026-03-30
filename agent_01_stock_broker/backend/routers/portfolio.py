from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from database import get_db
from models.portfolio import Holding, Transaction
from services.data.yahoo_finance import get_price, get_stock_info, get_usd_myr_rate
from services.portfolio import get_holdings_with_calculations, get_portfolio_summary

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/portfolio", tags=["portfolio"])


class HoldingCreateBody(BaseModel):
    ticker: str
    shares: float = Field(..., gt=0)
    avg_buy_price: float = Field(..., gt=0)
    broker: str = Field(default="webull", pattern="^(webull|moomoo)$")


class HoldingUpdateBody(BaseModel):
    shares: Optional[float] = Field(default=None, gt=0)
    avg_buy_price: Optional[float] = Field(default=None, gt=0)


class SellBody(BaseModel):
    shares: float = Field(..., gt=0)
    price_local: float = Field(..., gt=0)
    executed_at: Optional[datetime] = None
    notes: Optional[str] = None


@router.get("")
async def get_portfolio(db: Session = Depends(get_db)) -> dict[str, Any]:
    """Return portfolio summary with all holdings and calculations."""
    summary = get_portfolio_summary(db)
    holdings = get_holdings_with_calculations(db)
    return {
        **summary,
        "holdings": holdings,
    }


@router.get("/holdings")
async def list_holdings(db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    """Return all holdings with score, gain/loss, yield, ex_date."""
    return get_holdings_with_calculations(db)


@router.post("/holdings")
async def add_holding(
    body: HoldingCreateBody, db: Session = Depends(get_db)
) -> dict[str, Any]:
    """Add a new holding post-setup."""
    ticker = body.ticker.upper()

    info = get_stock_info(ticker)
    name = (info.get("name") or ticker) if info else ticker
    exchange = "MY" if ticker.endswith(".KL") else "US"

    # Check for existing active holding with same ticker + broker
    existing = (
        db.query(Holding)
        .filter(
            Holding.ticker == ticker,
            Holding.broker == body.broker,
            Holding.is_active == True,
        )
        .first()
    )

    usd_myr_rate = get_usd_myr_rate()
    price_data = get_price(ticker)
    current_price_local = price_data["price"] if price_data else body.avg_buy_price

    if existing:
        # Recalculate weighted average buy price
        total_shares = existing.shares + body.shares
        avg_price = (
            (existing.shares * existing.avg_buy_price_local + body.shares * body.avg_buy_price)
            / total_shares
        )
        existing.shares = total_shares
        existing.avg_buy_price_local = avg_price
        existing.updated_at = datetime.now(timezone.utc)

        price_myr = (
            body.avg_buy_price * usd_myr_rate if exchange == "US" else body.avg_buy_price
        )
        txn = Transaction(
            holding_id=existing.id,
            type="buy",
            shares=body.shares,
            price_local=body.avg_buy_price,
            price_myr=price_myr,
            total_myr=body.shares * price_myr,
            executed_at=datetime.now(timezone.utc),
        )
        db.add(txn)
        db.commit()
        db.refresh(existing)
        return {"id": existing.id, "ticker": ticker, "action": "updated"}

    # Create new holding
    holding = Holding(
        ticker=ticker,
        name=name,
        exchange=exchange,
        broker=body.broker,
        shares=body.shares,
        avg_buy_price_local=body.avg_buy_price,
        is_active=True,
    )
    db.add(holding)
    db.flush()

    price_myr = (
        body.avg_buy_price * usd_myr_rate if exchange == "US" else body.avg_buy_price
    )
    txn = Transaction(
        holding_id=holding.id,
        type="buy",
        shares=body.shares,
        price_local=body.avg_buy_price,
        price_myr=price_myr,
        total_myr=body.shares * price_myr,
        executed_at=datetime.now(timezone.utc),
    )
    db.add(txn)
    db.commit()
    db.refresh(holding)

    return {
        "id": holding.id,
        "ticker": ticker,
        "name": name,
        "exchange": exchange,
        "shares": holding.shares,
        "avg_buy_price_local": holding.avg_buy_price_local,
        "action": "created",
    }


@router.put("/holdings/{holding_id}")
async def update_holding(
    holding_id: int,
    body: HoldingUpdateBody,
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Update shares or avg_buy_price for a holding."""
    holding = (
        db.query(Holding)
        .filter(Holding.id == holding_id, Holding.is_active == True)
        .first()
    )
    if not holding:
        raise HTTPException(status_code=404, detail="Holding not found")

    if body.shares is not None:
        holding.shares = body.shares
    if body.avg_buy_price is not None:
        holding.avg_buy_price_local = body.avg_buy_price
    holding.updated_at = datetime.now(timezone.utc)
    db.commit()
    return {"ok": True, "id": holding_id}


@router.post("/holdings/{holding_id}/sell")
async def sell_holding(
    holding_id: int,
    body: SellBody,
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Log a partial or full sale. Marks holding inactive if fully sold."""
    holding = (
        db.query(Holding)
        .filter(Holding.id == holding_id, Holding.is_active == True)
        .first()
    )
    if not holding:
        raise HTTPException(status_code=404, detail="Holding not found")

    if body.shares > holding.shares:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot sell {body.shares} shares — only {holding.shares} held",
        )

    usd_myr_rate = get_usd_myr_rate()
    price_myr = (
        body.price_local * usd_myr_rate
        if holding.exchange == "US"
        else body.price_local
    )
    total_myr = body.shares * price_myr

    txn = Transaction(
        holding_id=holding.id,
        type="sell",
        shares=body.shares,
        price_local=body.price_local,
        price_myr=price_myr,
        total_myr=total_myr,
        executed_at=body.executed_at or datetime.now(timezone.utc),
        notes=body.notes,
    )
    db.add(txn)

    remaining = holding.shares - body.shares
    if remaining <= 0.0001:
        holding.shares = 0.0
        holding.is_active = False
    else:
        holding.shares = remaining

    holding.updated_at = datetime.now(timezone.utc)
    db.commit()

    return {
        "ok": True,
        "ticker": holding.ticker,
        "shares_sold": body.shares,
        "remaining_shares": holding.shares,
        "holding_active": holding.is_active,
        "total_myr": round(total_myr, 2),
    }
