from __future__ import annotations

import math
from calendar import month_name
from datetime import date
from typing import Any


def calculate_projection(
    current_value_myr: float,
    monthly_investment_myr: float,
    annual_return_rate: float = 0.092,
    years: int = 1,
) -> dict[str, Any]:
    """Project portfolio value with monthly contributions and compound growth.

    Uses standard Future Value of Annuity formula:
        FV = PV*(1+r)^n + PMT * [((1+r)^n - 1) / r]

    Returns: {projected_value, projected_dividends, projected_return, projected_return_pct}
    """
    monthly_rate = annual_return_rate / 12
    n = years * 12

    if monthly_rate == 0:
        future_value = current_value_myr + monthly_investment_myr * n
    else:
        # Compound existing portfolio
        existing_grown = current_value_myr * ((1 + monthly_rate) ** n)
        # FV of monthly contributions
        contributions_grown = monthly_investment_myr * (
            ((1 + monthly_rate) ** n - 1) / monthly_rate
        )
        future_value = existing_grown + contributions_grown

    total_invested = current_value_myr + monthly_investment_myr * n
    projected_return = future_value - total_invested
    projected_return_pct = (
        (future_value - current_value_myr) / current_value_myr * 100
        if current_value_myr > 0
        else 0.0
    )

    # Estimate dividends as ~3.5% of average portfolio value over the period
    avg_portfolio = (current_value_myr + future_value) / 2
    projected_dividends = avg_portfolio * 0.035 * years

    return {
        "projected_value": round(future_value, 2),
        "projected_dividends": round(projected_dividends, 2),
        "projected_return": round(projected_return, 2),
        "projected_return_pct": round(projected_return_pct, 2),
        "total_invested": round(total_invested, 2),
        "years": years,
    }


def calculate_500k_date(
    current_value_myr: float,
    monthly_investment_myr: float,
    usd_myr_rate: float,
    annual_return_rate: float = 0.092,
) -> dict[str, Any]:
    """Find the month count when portfolio crosses $500k USD (converted to MYR).

    Uses binary search up to 600 months (50 years).
    Returns {months, projected_date (YYYY-MM), formatted ("August 2031")}.
    """
    target_myr = 500_000 * usd_myr_rate
    monthly_rate = annual_return_rate / 12

    def _fv(n: int) -> float:
        if monthly_rate == 0:
            return current_value_myr + monthly_investment_myr * n
        existing = current_value_myr * ((1 + monthly_rate) ** n)
        contributions = monthly_investment_myr * (
            ((1 + monthly_rate) ** n - 1) / monthly_rate
        )
        return existing + contributions

    # Already there?
    if _fv(0) >= target_myr:
        today = date.today()
        return {
            "months": 0,
            "projected_date": today.strftime("%Y-%m"),
            "formatted": today.strftime("%B %Y"),
            "already_reached": True,
        }

    # Binary search: find smallest n where FV >= target
    lo, hi = 1, 600
    while lo < hi:
        mid = (lo + hi) // 2
        if _fv(mid) >= target_myr:
            hi = mid
        else:
            lo = mid + 1

    months = lo
    today = date.today()
    target_month = today.month + months
    target_year = today.year + (target_month - 1) // 12
    target_month = ((target_month - 1) % 12) + 1

    projected_date = f"{target_year:04d}-{target_month:02d}"
    formatted = f"{month_name[target_month]} {target_year}"

    return {
        "months": months,
        "projected_date": projected_date,
        "formatted": formatted,
        "already_reached": False,
        "target_myr": round(target_myr, 2),
    }


def calculate_scenario(
    current_value_myr: float,
    monthly_options: list[float],
    usd_myr_rate: float,
    annual_return_rate: float = 0.092,
) -> list[dict[str, Any]]:
    """For each monthly investment amount, return projected $500k date."""
    results = []
    for monthly in monthly_options:
        projection = calculate_500k_date(
            current_value_myr=current_value_myr,
            monthly_investment_myr=monthly,
            usd_myr_rate=usd_myr_rate,
            annual_return_rate=annual_return_rate,
        )
        results.append(
            {
                "monthly_investment_myr": monthly,
                **projection,
            }
        )
    return results


def get_milestones() -> list[dict[str, Any]]:
    """Return standard milestone amounts for the wealth journey."""
    myr_milestones = [
        (100_000, "MYR", "First RM100k"),
        (200_000, "MYR", "RM200k"),
        (300_000, "MYR", "RM300k"),
        (400_000, "MYR", "RM400k"),
        (500_000, "MYR", "RM500k"),
        (750_000, "MYR", "RM750k"),
        (1_000_000, "MYR", "RM1 Million"),
    ]
    usd_milestones = [
        (250_000, "USD", "USD 250k"),
        (500_000, "USD", "USD 500k — Primary Goal"),
    ]

    milestones = []
    for amount, currency, label in myr_milestones:
        milestones.append(
            {
                "amount": amount,
                "currency": currency,
                "myr_equivalent": amount,
                "label": label,
            }
        )
    for amount, currency, label in usd_milestones:
        # Use fallback 4.7 rate for display; actual rate fetched at runtime
        milestones.append(
            {
                "amount": amount,
                "currency": currency,
                "myr_equivalent": None,  # Caller should multiply by live USD/MYR rate
                "label": label,
            }
        )
    return milestones
