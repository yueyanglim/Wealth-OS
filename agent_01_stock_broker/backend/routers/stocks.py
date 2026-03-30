from __future__ import annotations

import logging
from typing import Any

from fastapi import APIRouter, HTTPException, Query

from services.data.yahoo_finance import get_price, search_ticker

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/stocks", tags=["stocks"])


@router.get("/search")
async def search_stocks(q: str = Query(..., min_length=1)) -> list[dict[str, Any]]:
    """Search for stocks by name or ticker symbol."""
    results = search_ticker(q)
    return results


@router.get("/price/{ticker}")
async def get_stock_price(ticker: str) -> dict[str, Any]:
    """Get the current price for a ticker (used by Confirm Trade flow)."""
    ticker = ticker.upper()
    price_data = get_price(ticker)
    if price_data is None:
        raise HTTPException(
            status_code=404, detail=f"Price data not available for {ticker}"
        )
    return price_data
