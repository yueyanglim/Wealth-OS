from __future__ import annotations

from datetime import datetime, timezone


def verify_price_data(
    data: dict, previous_price: float | None
) -> tuple[bool, str]:
    """Verify that a price data dict passes quality gates.

    Gate 1: Timestamp freshness — must be within the last 24 hours.
    Gate 2: Required fields present — ticker, price, currency, timestamp.
    Gate 3: Price sanity — within ±30% of previous close (skipped if no previous).

    Returns (is_valid, reason_if_failed).
    """
    # Gate 2: Required fields (check before timestamp parse)
    required_fields = ["ticker", "price", "currency", "timestamp"]
    for field in required_fields:
        if data.get(field) is None:
            return False, f"Missing required field: {field}"

    price = data["price"]
    if not isinstance(price, (int, float)) or price <= 0:
        return False, f"Invalid price value: {price}"

    # Gate 1: Timestamp freshness
    try:
        ts_str = data["timestamp"]
        if isinstance(ts_str, str):
            # Handle both with and without timezone info
            if ts_str.endswith("Z"):
                ts_str = ts_str.replace("Z", "+00:00")
            ts = datetime.fromisoformat(ts_str)
            if ts.tzinfo is None:
                ts = ts.replace(tzinfo=timezone.utc)
        elif isinstance(ts_str, datetime):
            ts = ts_str
            if ts.tzinfo is None:
                ts = ts.replace(tzinfo=timezone.utc)
        else:
            return False, f"Unrecognised timestamp type: {type(ts_str)}"

        now = datetime.now(timezone.utc)
        age_hours = (now - ts).total_seconds() / 3600
        if age_hours > 24:
            return False, f"Price data is stale ({age_hours:.1f} hours old)"
    except Exception as exc:
        return False, f"Could not parse timestamp: {exc}"

    # Gate 3: Price sanity vs previous close
    if previous_price is not None and previous_price > 0:
        change_ratio = abs(price - previous_price) / previous_price
        if change_ratio > 0.30:
            return (
                False,
                f"Price {price:.4f} is {change_ratio*100:.1f}% away from previous "
                f"close {previous_price:.4f} (limit 30%)",
            )

    return True, ""
