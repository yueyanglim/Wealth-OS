from __future__ import annotations

import logging
from datetime import date, datetime, timezone
from typing import Any

import pandas as pd
import yfinance as yf

from config import settings

logger = logging.getLogger(__name__)


def get_price(ticker: str) -> dict[str, Any] | None:
    """Return current price dict for ticker.

    Returns: {ticker, price, currency, timestamp} or None on failure.
    """
    try:
        t = yf.Ticker(ticker)
        info = t.fast_info
        price = getattr(info, "last_price", None)
        if price is None or price == 0:
            # fallback: try regular_market_price
            price = getattr(info, "regular_market_price", None)
        if price is None:
            return None
        currency = getattr(info, "currency", "USD") or "USD"
        return {
            "ticker": ticker,
            "price": float(price),
            "currency": currency,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
    except Exception as exc:
        logger.error("get_price(%s) failed: %s", ticker, exc)
        return None


def get_stock_info(ticker: str) -> dict[str, Any] | None:
    """Return fundamental info dict for ticker.

    Returns dict with: name, sector, industry, market_cap, pe_ratio, eps,
    dividend_yield, beta — or None on failure.
    """
    try:
        t = yf.Ticker(ticker)
        info = t.info or {}

        def _safe(key: str, cast=float, default=None):
            val = info.get(key)
            if val is None:
                return default
            try:
                return cast(val)
            except (TypeError, ValueError):
                return default

        return {
            "ticker": ticker,
            "name": info.get("longName") or info.get("shortName") or ticker,
            "sector": info.get("sector") or "",
            "industry": info.get("industry") or "",
            "market_cap": _safe("marketCap"),
            "pe_ratio": _safe("trailingPE"),
            "eps": _safe("trailingEps"),
            "dividend_yield": _safe("dividendYield"),
            "beta": _safe("beta"),
            "currency": info.get("currency") or "USD",
            "exchange": info.get("exchange") or "",
        }
    except Exception as exc:
        logger.error("get_stock_info(%s) failed: %s", ticker, exc)
        return None


def get_ohlcv(ticker: str, period: str = "1y") -> pd.DataFrame | None:
    """Return OHLCV DataFrame for ticker over the given period.

    Returns DataFrame with columns: Open, High, Low, Close, Volume — or None.
    """
    try:
        t = yf.Ticker(ticker)
        df = t.history(period=period, auto_adjust=True)
        if df is None or df.empty:
            return None
        df = df[["Open", "High", "Low", "Close", "Volume"]].copy()
        df.index = pd.to_datetime(df.index)
        return df
    except Exception as exc:
        logger.error("get_ohlcv(%s, %s) failed: %s", ticker, period, exc)
        return None


def get_dividends(ticker: str) -> pd.DataFrame | None:
    """Return dividend history DataFrame for ticker.

    Returns DataFrame indexed by date with column 'Dividends' — or None.
    """
    try:
        t = yf.Ticker(ticker)
        divs = t.dividends
        if divs is None or divs.empty:
            return None
        return divs.to_frame(name="Dividends")
    except Exception as exc:
        logger.error("get_dividends(%s) failed: %s", ticker, exc)
        return None


def get_ex_date(ticker: str) -> date | None:
    """Return the next ex-dividend date for ticker, or None if unavailable."""
    try:
        t = yf.Ticker(ticker)
        info = t.info or {}
        ex_ts = info.get("exDividendDate")
        if ex_ts is None:
            return None
        # yfinance returns a unix timestamp (int) or already a date
        if isinstance(ex_ts, (int, float)):
            return date.fromtimestamp(ex_ts)
        if isinstance(ex_ts, date):
            return ex_ts
        return None
    except Exception as exc:
        logger.error("get_ex_date(%s) failed: %s", ticker, exc)
        return None


def get_usd_myr_rate() -> float:
    """Fetch live USD/MYR exchange rate. Falls back to config value on failure."""
    try:
        ticker = yf.Ticker("USDMYR=X")
        info = ticker.fast_info
        price = getattr(info, "last_price", None)
        if price and float(price) > 0:
            return float(price)
    except Exception as exc:
        logger.warning("get_usd_myr_rate failed, using fallback: %s", exc)
    return settings.USD_MYR_RATE_FALLBACK


def search_ticker(query: str) -> list[dict[str, Any]]:
    """Search for stocks by name or ticker.

    Returns up to 10 results: [{ticker, name, exchange, price}].
    Appends .KL for Bursa stocks when needed.
    """
    results: list[dict[str, Any]] = []
    query = query.strip()
    if not query:
        return results

    # Direct ticker lookup first (handles both US and MY with .KL suffix)
    candidates = [query.upper()]
    if not query.upper().endswith(".KL"):
        candidates.append(query.upper() + ".KL")

    for candidate in candidates:
        try:
            t = yf.Ticker(candidate)
            info = t.info or {}
            name = info.get("longName") or info.get("shortName") or ""
            if not name:
                continue
            price_data = get_price(candidate)
            price = price_data["price"] if price_data else 0.0
            exchange_code = info.get("exchange") or ""
            exchange = "MY" if candidate.endswith(".KL") else "US"
            results.append(
                {
                    "ticker": candidate,
                    "name": name,
                    "exchange": exchange,
                    "exchange_code": exchange_code,
                    "price": price,
                    "currency": info.get("currency") or ("MYR" if exchange == "MY" else "USD"),
                    "sector": info.get("sector") or "",
                }
            )
            if len(results) >= 10:
                break
        except Exception:
            continue

    # If direct lookup didn't find anything, try a basic search via yfinance Search
    if not results:
        try:
            search = yf.Search(query, max_results=10)
            quotes = search.quotes or []
            for q in quotes[:10]:
                ticker_sym = q.get("symbol", "")
                if not ticker_sym:
                    continue
                exchange = "MY" if ticker_sym.endswith(".KL") else "US"
                results.append(
                    {
                        "ticker": ticker_sym,
                        "name": q.get("longname") or q.get("shortname") or ticker_sym,
                        "exchange": exchange,
                        "exchange_code": q.get("exchDisp") or "",
                        "price": q.get("regularMarketPrice") or 0.0,
                        "currency": q.get("currency") or ("MYR" if exchange == "MY" else "USD"),
                        "sector": "",
                    }
                )
        except Exception as exc:
            logger.warning("search_ticker yf.Search failed for '%s': %s", query, exc)

    return results[:10]
