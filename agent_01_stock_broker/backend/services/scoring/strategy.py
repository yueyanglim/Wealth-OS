from __future__ import annotations

import logging
from datetime import date, datetime
from typing import Any

import numpy as np
import pandas as pd

logger = logging.getLogger(__name__)

try:
    import ta
    TA_AVAILABLE = True
except ImportError:
    TA_AVAILABLE = False


def _rsi_last(close: pd.Series, window: int = 14) -> float | None:
    """Calculate last RSI value."""
    try:
        if TA_AVAILABLE:
            rsi = ta.momentum.RSIIndicator(close, window=window).rsi()
        else:
            delta = close.diff()
            gain = delta.clip(lower=0).rolling(window).mean()
            loss = (-delta.clip(upper=0)).rolling(window).mean()
            rs = gain / loss.replace(0, np.nan)
            rsi = 100 - (100 / (1 + rs))

        valid = rsi.dropna()
        return float(valid.iloc[-1]) if not valid.empty else None
    except Exception:
        return None


def screen_buy_the_dip(
    ticker: str, ohlcv: pd.DataFrame, info: dict[str, Any]
) -> float:
    """Score how well the stock matches 'buy the dip' criteria.

    Signals: RSI < 40, price below 50-day SMA, volume spike.
    Returns score 0-10.
    """
    if ohlcv is None or ohlcv.empty or len(ohlcv) < 20:
        return 5.0

    close = ohlcv["Close"]
    volume = ohlcv["Volume"]
    score_components: list[float] = []

    # RSI < 40
    rsi = _rsi_last(close)
    if rsi is not None:
        if rsi < 30:
            score_components.append(10.0)
        elif rsi < 40:
            score_components.append(7.5)
        elif rsi < 50:
            score_components.append(5.0)
        else:
            score_components.append(2.0)
    else:
        score_components.append(5.0)

    # Price below 50-day SMA
    sma50 = close.rolling(50).mean()
    if len(sma50.dropna()) > 0:
        sma50_val = float(sma50.dropna().iloc[-1])
        current_price = float(close.iloc[-1])
        pct_below = (sma50_val - current_price) / sma50_val
        if pct_below > 0.05:
            score_components.append(10.0)
        elif pct_below > 0:
            score_components.append(7.0)
        elif pct_below > -0.02:
            score_components.append(5.0)
        else:
            score_components.append(2.0)
    else:
        score_components.append(5.0)

    # Volume spike (current vs 20-day avg)
    vol_avg = volume.rolling(20).mean()
    if len(vol_avg.dropna()) > 0:
        last_vol = float(volume.iloc[-1])
        avg_vol = float(vol_avg.dropna().iloc[-1])
        if avg_vol > 0:
            vol_ratio = last_vol / avg_vol
            if vol_ratio >= 2.0:
                score_components.append(10.0)
            elif vol_ratio >= 1.5:
                score_components.append(7.0)
            elif vol_ratio >= 1.0:
                score_components.append(5.0)
            else:
                score_components.append(3.0)
        else:
            score_components.append(5.0)
    else:
        score_components.append(5.0)

    return round(sum(score_components) / len(score_components), 2) if score_components else 5.0


def screen_momentum(ticker: str, ohlcv: pd.DataFrame) -> float:
    """Score how well the stock matches momentum criteria.

    Signals: positive 20-day return, above all MAs, RSI 50-65.
    Returns score 0-10.
    """
    if ohlcv is None or ohlcv.empty or len(ohlcv) < 20:
        return 5.0

    close = ohlcv["Close"]
    score_components: list[float] = []

    current_price = float(close.iloc[-1])

    # 20-day return
    if len(close) >= 20:
        price_20d = float(close.iloc[-20])
        ret_20d = (current_price - price_20d) / price_20d
        if ret_20d > 0.10:
            score_components.append(10.0)
        elif ret_20d > 0.05:
            score_components.append(8.0)
        elif ret_20d > 0:
            score_components.append(6.0)
        else:
            score_components.append(2.0)
    else:
        score_components.append(5.0)

    # Above all MAs (50-day and 20-day at least)
    above_mas = 0
    total_mas = 0
    for window in [20, 50, 200]:
        if len(close) >= window:
            ma_val = float(close.rolling(window).mean().dropna().iloc[-1])
            total_mas += 1
            if current_price > ma_val:
                above_mas += 1
    if total_mas > 0:
        ratio = above_mas / total_mas
        score_components.append(ratio * 10.0)
    else:
        score_components.append(5.0)

    # RSI 50-65 sweet spot
    rsi = _rsi_last(close)
    if rsi is not None:
        if 50 <= rsi <= 65:
            score_components.append(10.0)
        elif 45 <= rsi < 50 or 65 < rsi <= 70:
            score_components.append(6.0)
        elif rsi > 70:
            score_components.append(2.0)  # Overbought — late momentum
        else:
            score_components.append(3.0)
    else:
        score_components.append(5.0)

    return round(sum(score_components) / len(score_components), 2) if score_components else 5.0


def screen_dividend_capture(
    ticker: str, info: dict[str, Any], ex_date: date | None
) -> float:
    """Score how well the stock matches dividend capture criteria.

    Signals: div yield > 2%, ex-date within 30 days.
    Returns score 0-10.
    """
    score_components: list[float] = []

    # Dividend yield > 2%
    div_yield = info.get("dividend_yield")
    if div_yield is not None:
        yield_pct = div_yield * 100 if div_yield < 1 else div_yield
        if yield_pct >= 5:
            score_components.append(10.0)
        elif yield_pct >= 3:
            score_components.append(8.0)
        elif yield_pct >= 2:
            score_components.append(6.0)
        elif yield_pct >= 1:
            score_components.append(4.0)
        else:
            score_components.append(1.0)
    else:
        score_components.append(2.0)

    # Ex-date proximity
    if ex_date is not None:
        today = date.today()
        days_to_ex = (ex_date - today).days
        if 0 <= days_to_ex <= 7:
            score_components.append(10.0)
        elif 0 <= days_to_ex <= 14:
            score_components.append(8.0)
        elif 0 <= days_to_ex <= 30:
            score_components.append(6.0)
        elif days_to_ex < 0:
            # Ex-date passed — next quarter likely 60-90 days away
            score_components.append(3.0)
        else:
            score_components.append(4.0)
    else:
        # No ex-date info — half credit if yield is decent
        score_components.append(4.0)

    return round(sum(score_components) / len(score_components), 2) if score_components else 3.0


def screen_value_investing(ticker: str, info: dict[str, Any]) -> float:
    """Score how well the stock matches value investing criteria.

    Signals: P/E < 15, positive EPS, market cap > 1B.
    Returns score 0-10.
    """
    score_components: list[float] = []

    # P/E < 15
    pe = info.get("pe_ratio")
    if pe is not None:
        if pe < 0:
            score_components.append(1.0)
        elif pe < 10:
            score_components.append(10.0)
        elif pe < 15:
            score_components.append(8.0)
        elif pe < 20:
            score_components.append(5.0)
        elif pe < 30:
            score_components.append(3.0)
        else:
            score_components.append(1.0)
    else:
        score_components.append(4.0)

    # Positive EPS
    eps = info.get("eps")
    if eps is not None:
        if eps > 0:
            score_components.append(8.0)
        else:
            score_components.append(1.0)
    else:
        score_components.append(4.0)

    # Market cap > 1B (quality filter)
    market_cap = info.get("market_cap")
    if market_cap is not None:
        if market_cap >= 10_000_000_000:  # 10B+
            score_components.append(10.0)
        elif market_cap >= 1_000_000_000:  # 1B+
            score_components.append(7.0)
        elif market_cap >= 100_000_000:  # 100M+
            score_components.append(4.0)
        else:
            score_components.append(1.0)
    else:
        score_components.append(4.0)

    return round(sum(score_components) / len(score_components), 2) if score_components else 4.0


def score_strategy(
    ticker: str,
    ohlcv: pd.DataFrame,
    info: dict[str, Any],
    ex_date: date | None,
) -> dict[str, Any]:
    """Run all 4 strategy screens and pick the best match.

    Returns {score, best_strategy, strategy_scores, reasoning}.
    """
    strategy_scores: dict[str, float] = {
        "buy_the_dip": screen_buy_the_dip(ticker, ohlcv, info),
        "momentum": screen_momentum(ticker, ohlcv),
        "dividend_capture": screen_dividend_capture(ticker, info, ex_date),
        "value_investing": screen_value_investing(ticker, info),
    }

    best_strategy = max(strategy_scores, key=lambda k: strategy_scores[k])
    best_score = strategy_scores[best_strategy]

    strategy_labels = {
        "buy_the_dip": "Buy the Dip",
        "momentum": "Momentum",
        "dividend_capture": "Dividend Capture",
        "value_investing": "Value Investing",
    }

    reasoning = (
        f"Best strategy match: {strategy_labels[best_strategy]} "
        f"(score {best_score:.1f}/10). "
        f"All scores: "
        + ", ".join(
            f"{strategy_labels[k]}={v:.1f}"
            for k, v in strategy_scores.items()
        )
    )

    # Expected return and window based on strategy
    expected_return_pct, expected_window_days = _strategy_expectations(best_strategy, best_score)

    return {
        "score": round(best_score, 2),
        "best_strategy": best_strategy,
        "strategy_scores": strategy_scores,
        "reasoning": reasoning,
        "expected_return_pct": expected_return_pct,
        "expected_window_days": expected_window_days,
    }


def _strategy_expectations(strategy: str, score: float) -> tuple[float, int]:
    """Estimate expected return % and window days based on strategy type and score."""
    base_returns = {
        "buy_the_dip": (8.0, 30),
        "momentum": (12.0, 60),
        "dividend_capture": (4.0, 90),
        "value_investing": (15.0, 180),
    }
    base_ret, base_days = base_returns.get(strategy, (8.0, 90))
    # Scale by score (5 = base, 10 = 1.5x, 0 = 0.5x)
    scale = 0.5 + (score / 10.0)
    return round(base_ret * scale, 1), base_days
