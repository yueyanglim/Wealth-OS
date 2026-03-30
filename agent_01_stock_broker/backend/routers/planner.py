from __future__ import annotations

import logging
from typing import Any

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from database import get_db
from models.user import UserProfile
from services.data.yahoo_finance import get_usd_myr_rate
from services.planner import (
    calculate_500k_date,
    calculate_projection,
    calculate_scenario,
    get_milestones,
)
from services.portfolio import get_portfolio_summary

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/planner", tags=["planner"])


def _get_user_or_default(db: Session) -> UserProfile:
    user = db.query(UserProfile).first()
    if not user:
        user = UserProfile()
    return user


@router.get("")
async def get_planner_data(db: Session = Depends(get_db)) -> dict[str, Any]:
    """Return full planner data: net worth, progress, projections, milestones, dividend tracker."""
    user = _get_user_or_default(db)
    portfolio_summary = get_portfolio_summary(db)
    usd_myr_rate = get_usd_myr_rate()

    current_value_myr = portfolio_summary.get("current_value_myr", 0.0)
    monthly_investment_myr = user.monthly_investment_myr or 0.0

    # $500k progress
    target_myr = user.target_amount_usd * usd_myr_rate
    progress_pct = (
        min(current_value_myr / target_myr * 100, 100.0) if target_myr > 0 else 0.0
    )

    # Projected $500k date
    projected_500k = calculate_500k_date(
        current_value_myr=current_value_myr,
        monthly_investment_myr=monthly_investment_myr,
        usd_myr_rate=usd_myr_rate,
    )

    # 1-year projection
    one_year = calculate_projection(
        current_value_myr=current_value_myr,
        monthly_investment_myr=monthly_investment_myr,
        years=1,
    )

    # 3-year and 5-year projections
    three_year = calculate_projection(
        current_value_myr=current_value_myr,
        monthly_investment_myr=monthly_investment_myr,
        years=3,
    )
    five_year = calculate_projection(
        current_value_myr=current_value_myr,
        monthly_investment_myr=monthly_investment_myr,
        years=5,
    )

    # Milestones with MYR equivalents filled in
    raw_milestones = get_milestones()
    milestones = []
    for m in raw_milestones:
        myr_eq = m["myr_equivalent"]
        if myr_eq is None:
            myr_eq = m["amount"] * usd_myr_rate
        reached = current_value_myr >= myr_eq
        milestones.append(
            {
                **m,
                "myr_equivalent": round(myr_eq, 2),
                "reached": reached,
                "progress_pct": min(current_value_myr / myr_eq * 100, 100.0) if myr_eq > 0 else 0.0,
            }
        )

    # Dividend tracker
    annual_div = portfolio_summary.get("annual_dividend_income_myr", 0.0)
    monthly_div = annual_div / 12 if annual_div else 0.0

    # Scenario options: 500, 1000, 1500, 2000, 3000, 5000 MYR/month
    scenario_options = [500.0, 1000.0, 1500.0, 2000.0, 3000.0, 5000.0]
    scenarios = calculate_scenario(
        current_value_myr=current_value_myr,
        monthly_options=scenario_options,
        usd_myr_rate=usd_myr_rate,
    )

    return {
        "net_worth_myr": current_value_myr,
        "net_worth_usd": round(current_value_myr / usd_myr_rate, 2) if usd_myr_rate > 0 else 0.0,
        "target_amount_usd": user.target_amount_usd,
        "target_myr": round(target_myr, 2),
        "progress_pct": round(progress_pct, 2),
        "projected_500k": projected_500k,
        "one_year_projection": one_year,
        "three_year_projection": three_year,
        "five_year_projection": five_year,
        "milestones": milestones,
        "dividend_tracker": {
            "annual_income_myr": round(annual_div, 2),
            "monthly_income_myr": round(monthly_div, 2),
        },
        "scenarios": scenarios,
        "monthly_investment_myr": monthly_investment_myr,
        "usd_myr_rate": usd_myr_rate,
        "risk_level": user.risk_level,
    }


@router.get("/scenario")
async def get_scenario(
    monthly: float = Query(..., gt=0, description="Monthly investment in MYR"),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Return projected $500k date for a given monthly investment amount."""
    portfolio_summary = get_portfolio_summary(db)
    usd_myr_rate = get_usd_myr_rate()
    current_value_myr = portfolio_summary.get("current_value_myr", 0.0)

    result = calculate_500k_date(
        current_value_myr=current_value_myr,
        monthly_investment_myr=monthly,
        usd_myr_rate=usd_myr_rate,
    )
    return {
        "monthly_investment_myr": monthly,
        **result,
    }
