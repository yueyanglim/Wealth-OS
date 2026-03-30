from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from database import get_db
from models.portfolio import Holding
from models.user import UserProfile
from services.data.yahoo_finance import get_price, get_stock_info

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/setup", tags=["setup"])


def _get_or_create_user(db: Session) -> UserProfile:
    user = db.query(UserProfile).first()
    if not user:
        user = UserProfile()
        db.add(user)
        db.commit()
        db.refresh(user)
    return user


# --- Pydantic schemas ---


class Step1Body(BaseModel):
    target_amount_usd: float = Field(default=500000, gt=0)
    current_portfolio_estimate: float = Field(default=0.0, ge=0)
    monthly_investment_myr: float = Field(default=0.0, ge=0)
    target_year: Optional[int] = None


class Step2Body(BaseModel):
    risk_level: str = Field(..., pattern="^(conservative|balanced|aggressive)$")


class Step3Body(BaseModel):
    broker_webull: bool = True
    broker_moomoo: bool = True
    w8ben_confirmed: str = Field(default="not_sure", pattern="^(yes|no|not_sure)$")
    currency_preference: str = Field(default="myr", pattern="^(myr|usd|both)$")


class HoldingBody(BaseModel):
    ticker: str
    shares: float = Field(..., gt=0)
    avg_buy_price: float = Field(..., gt=0)
    broker: str = Field(default="webull", pattern="^(webull|moomoo)$")


class Step5Body(BaseModel):
    sectors_preferred: list[str] = Field(default_factory=list)
    stock_types_preferred: list[str] = Field(default_factory=list)
    sectors_avoided: list[str] = Field(default_factory=list)
    notifications_enabled: bool = True


# --- Endpoints ---


@router.get("/status")
async def get_setup_status(db: Session = Depends(get_db)) -> dict[str, Any]:
    """Return current setup wizard state."""
    user = _get_or_create_user(db)
    return {
        "setup_completed": user.setup_completed,
        "current_step": user.setup_step,
    }


@router.post("/step1")
async def save_step1(body: Step1Body, db: Session = Depends(get_db)) -> dict[str, Any]:
    """Save financial goals — Step 1."""
    user = _get_or_create_user(db)
    user.target_amount_usd = body.target_amount_usd
    user.current_portfolio_estimate = body.current_portfolio_estimate
    user.monthly_investment_myr = body.monthly_investment_myr
    user.target_year = body.target_year
    user.setup_step = max(user.setup_step, 2)
    user.updated_at = datetime.now(timezone.utc)
    db.commit()
    return {"ok": True, "step": 1}


@router.post("/step2")
async def save_step2(body: Step2Body, db: Session = Depends(get_db)) -> dict[str, Any]:
    """Save risk level — Step 2."""
    user = _get_or_create_user(db)
    user.risk_level = body.risk_level
    user.setup_step = max(user.setup_step, 3)
    user.updated_at = datetime.now(timezone.utc)
    db.commit()
    return {"ok": True, "step": 2}


@router.post("/step3")
async def save_step3(body: Step3Body, db: Session = Depends(get_db)) -> dict[str, Any]:
    """Save broker & currency preferences — Step 3."""
    import json

    user = _get_or_create_user(db)
    user.broker_webull = body.broker_webull
    user.broker_moomoo = body.broker_moomoo
    user.w8ben_confirmed = body.w8ben_confirmed
    user.currency_preference = body.currency_preference
    user.setup_step = max(user.setup_step, 4)
    user.updated_at = datetime.now(timezone.utc)
    db.commit()
    return {"ok": True, "step": 3}


@router.post("/step4/holding")
async def add_holding(
    body: HoldingBody, db: Session = Depends(get_db)
) -> dict[str, Any]:
    """Add a holding during setup — Step 4."""
    ticker = body.ticker.upper()

    # Resolve stock name and exchange
    info = get_stock_info(ticker)
    name = (info.get("name") or ticker) if info else ticker
    exchange = "MY" if ticker.endswith(".KL") else "US"

    # Get current price for display
    price_data = get_price(ticker)
    current_price = price_data["price"] if price_data else body.avg_buy_price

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
    db.commit()
    db.refresh(holding)

    return {
        "id": holding.id,
        "ticker": holding.ticker,
        "name": holding.name,
        "exchange": holding.exchange,
        "broker": holding.broker,
        "shares": holding.shares,
        "avg_buy_price_local": holding.avg_buy_price_local,
        "current_price": current_price,
    }


@router.delete("/step4/holding/{holding_id}")
async def delete_holding(
    holding_id: int, db: Session = Depends(get_db)
) -> dict[str, Any]:
    """Remove a holding during setup — Step 4."""
    holding = db.query(Holding).filter(Holding.id == holding_id).first()
    if not holding:
        raise HTTPException(status_code=404, detail="Holding not found")
    db.delete(holding)
    db.commit()
    return {"ok": True, "deleted_id": holding_id}


@router.get("/step4/holdings")
async def get_setup_holdings(db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    """Return holdings entered so far during setup."""
    holdings = db.query(Holding).filter(Holding.is_active == True).all()
    return [
        {
            "id": h.id,
            "ticker": h.ticker,
            "name": h.name,
            "exchange": h.exchange,
            "broker": h.broker,
            "shares": h.shares,
            "avg_buy_price_local": h.avg_buy_price_local,
        }
        for h in holdings
    ]


@router.post("/step5")
async def save_step5(body: Step5Body, db: Session = Depends(get_db)) -> dict[str, Any]:
    """Save preferences and mark setup complete — Step 5."""
    import json

    user = _get_or_create_user(db)
    user.sectors_preferred = json.dumps(body.sectors_preferred)
    user.stock_types_preferred = json.dumps(body.stock_types_preferred)
    user.sectors_avoided = json.dumps(body.sectors_avoided)
    user.notifications_enabled = body.notifications_enabled
    user.setup_completed = True
    user.setup_step = 5
    user.updated_at = datetime.now(timezone.utc)
    db.commit()
    return {"ok": True, "setup_completed": True}
