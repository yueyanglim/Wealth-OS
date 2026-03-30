from __future__ import annotations

import logging
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from models.dividend import DividendEvent
from models.portfolio import Holding
from services.data.yahoo_finance import get_ex_date, get_stock_info, get_usd_myr_rate

logger = logging.getLogger(__name__)


def refresh_dividend_events(db: Session) -> None:
    """Upsert DividendEvent records for all active holdings.

    Called weekly (not nightly) since ex-dates don't change daily.
    """
    logger.info("[div_calendar] Starting dividend calendar refresh ...")

    active_holdings = (
        db.query(Holding)
        .filter(Holding.is_active == True)
        .all()
    )

    if not active_holdings:
        logger.info("[div_calendar] No active holdings — skipping")
        return

    usd_myr_rate = get_usd_myr_rate()
    updated = 0
    skipped = 0

    for holding in active_holdings:
        ticker = holding.ticker
        try:
            ex_date = get_ex_date(ticker)
            if ex_date is None:
                skipped += 1
                continue

            info = get_stock_info(ticker)
            amount_local = 0.0
            currency = "USD" if holding.exchange == "US" else "MYR"
            if info:
                div_yield = info.get("dividend_yield")
                if div_yield is not None:
                    yield_pct = div_yield * 100 if div_yield < 1 else div_yield
                    # Estimate quarterly dividend amount from current price + yield
                    # (annual yield / 4 quarters)
                    price_data_info = info
                    # Use a rough estimate: annual_dividend = price * yield / 100
                    # We don't have the exact declared dividend amount from yfinance info
                    # so we approximate
                    last_price = holding.avg_buy_price_local  # use last known price
                    amount_local = round(last_price * (yield_pct / 100) / 4, 4)

            amount_myr = (
                amount_local * usd_myr_rate
                if holding.exchange == "US"
                else amount_local
            )

            # Upsert: check if we already have this ticker + ex_date combo
            existing = (
                db.query(DividendEvent)
                .filter(
                    DividendEvent.ticker == ticker,
                    DividendEvent.ex_date == ex_date,
                )
                .first()
            )

            if existing:
                existing.amount_local = amount_local
                existing.amount_myr = amount_myr
                existing.currency = currency
            else:
                event = DividendEvent(
                    ticker=ticker,
                    ex_date=ex_date,
                    pay_date=None,
                    amount_local=amount_local,
                    currency=currency,
                    amount_myr=amount_myr,
                    confirmed=False,
                    created_at=datetime.now(timezone.utc),
                )
                db.add(event)

            updated += 1

        except Exception as exc:
            logger.error("[div_calendar] Error processing %s: %s", ticker, exc)
            skipped += 1

    try:
        db.commit()
        logger.info(
            "[div_calendar] Dividend calendar refresh complete: updated=%d skipped=%d",
            updated,
            skipped,
        )
    except Exception as exc:
        db.rollback()
        logger.error("[div_calendar] Commit failed: %s", exc)
