from __future__ import annotations

import logging
from typing import Any

import numpy as np
import pandas as pd

logger = logging.getLogger(__name__)

# Try to import ta library; provide graceful fallback if unavailable
try:
    import ta
    TA_AVAILABLE = True
except ImportError:
    TA_AVAILABLE = False
    logger.warning("'ta' library not found — technical scoring will use numpy fallbacks")


def _safe_last(series: "pd.Series") -> float | None:
    """Return last valid float from a Series, or None."""
    if series is None or series.empty:
        return None
    val = series.dropna()
    if val.empty:
        return None
    return float(val.iloc[-1])


def score_technical(ticker: str, ohlcv: pd.DataFrame) -> dict[str, Any]:
    """Score a stock on technical indicators.

    Uses the `ta` library for:
      RSI, SMA50/SMA200, Volume trend, 20-day momentum,
      Bollinger Band position, MACD.

    Returns {score, indicators, reasoning}.
    """
    if ohlcv is None or ohlcv.empty or len(ohlcv) < 20:
        return {
            "score": 5.0,
            "indicators": {},
            "reasoning": "Insufficient OHLCV data for technical analysis (neutral 5)",
        }

    close = ohlcv["Close"]
    volume = ohlcv["Volume"]
    high = ohlcv["High"]
    low = ohlcv["Low"]

    indicator_scores: dict[str, float] = {}
    indicators: dict[str, Any] = {}
    reasons: list[str] = []

    # --- RSI (14-day) ---
    try:
        if TA_AVAILABLE:
            rsi_series = ta.momentum.RSIIndicator(close, window=14).rsi()
        else:
            # Simple Wilder RSI fallback
            delta = close.diff()
            gain = delta.clip(lower=0).rolling(14).mean()
            loss = (-delta.clip(upper=0)).rolling(14).mean()
            rs = gain / loss.replace(0, np.nan)
            rsi_series = 100 - (100 / (1 + rs))

        rsi = _safe_last(rsi_series)
        if rsi is not None:
            indicators["rsi"] = round(rsi, 2)
            if rsi < 30:
                rsi_score = 9.0
                reasons.append(f"RSI oversold ({rsi:.1f}) — buy signal")
            elif rsi <= 60:
                rsi_score = 6.0
                reasons.append(f"RSI neutral ({rsi:.1f})")
            else:
                rsi_score = 3.0
                reasons.append(f"RSI overbought ({rsi:.1f}) — caution")
        else:
            rsi_score = 5.0
            reasons.append("RSI unavailable")
    except Exception as exc:
        logger.debug("RSI calc failed for %s: %s", ticker, exc)
        rsi_score = 5.0
        reasons.append("RSI calculation error")
    indicator_scores["rsi"] = rsi_score

    # --- Golden Cross: SMA50 vs SMA200 ---
    try:
        sma50 = close.rolling(50).mean()
        sma200 = close.rolling(200).mean()
        sma50_val = _safe_last(sma50)
        sma200_val = _safe_last(sma200)
        current_price = _safe_last(close)

        if sma50_val is not None and sma200_val is not None:
            indicators["sma50"] = round(sma50_val, 4)
            indicators["sma200"] = round(sma200_val, 4)
            if sma50_val > sma200_val:
                sma_score = 8.0
                reasons.append("SMA50 > SMA200 (golden cross — bullish)")
            else:
                sma_score = 4.0
                reasons.append("SMA50 < SMA200 (death cross — bearish)")
        elif sma50_val is not None and current_price is not None:
            indicators["sma50"] = round(sma50_val, 4)
            sma_score = 8.0 if current_price > sma50_val else 4.0
            reasons.append(
                f"Price {'above' if current_price > sma50_val else 'below'} SMA50"
            )
        else:
            sma_score = 5.0
            reasons.append("SMA data insufficient")
    except Exception as exc:
        logger.debug("SMA calc failed for %s: %s", ticker, exc)
        sma_score = 5.0
        reasons.append("SMA calculation error")
    indicator_scores["sma_cross"] = sma_score

    # --- Volume Trend ---
    try:
        vol_20avg = volume.rolling(20).mean()
        last_vol = _safe_last(volume)
        last_vol_avg = _safe_last(vol_20avg)
        if last_vol is not None and last_vol_avg is not None and last_vol_avg > 0:
            vol_ratio = last_vol / last_vol_avg
            indicators["volume_ratio"] = round(vol_ratio, 2)
            if vol_ratio >= 1.0:
                vol_score = 7.0
                reasons.append(f"Volume above 20-day avg ({vol_ratio:.1f}x)")
            else:
                vol_score = 5.0
                reasons.append(f"Volume below 20-day avg ({vol_ratio:.1f}x)")
        else:
            vol_score = 5.0
            reasons.append("Volume data unavailable")
    except Exception as exc:
        logger.debug("Volume calc failed for %s: %s", ticker, exc)
        vol_score = 5.0
        reasons.append("Volume calculation error")
    indicator_scores["volume"] = vol_score

    # --- 20-day Price Momentum ---
    try:
        if len(close) >= 20:
            price_now = float(close.iloc[-1])
            price_20d = float(close.iloc[-20])
            momentum_pct = (price_now - price_20d) / price_20d * 100
            indicators["momentum_20d_pct"] = round(momentum_pct, 2)
            if momentum_pct > 5:
                mom_score = 8.0
                reasons.append(f"Strong 20-day momentum (+{momentum_pct:.1f}%)")
            elif momentum_pct >= 0:
                mom_score = 6.0
                reasons.append(f"Mild positive momentum (+{momentum_pct:.1f}%)")
            else:
                mom_score = 4.0
                reasons.append(f"Negative 20-day momentum ({momentum_pct:.1f}%)")
        else:
            mom_score = 5.0
            reasons.append("Insufficient data for momentum")
    except Exception as exc:
        logger.debug("Momentum calc failed for %s: %s", ticker, exc)
        mom_score = 5.0
        reasons.append("Momentum calculation error")
    indicator_scores["momentum"] = mom_score

    # --- Bollinger Band Position ---
    try:
        if TA_AVAILABLE:
            bb = ta.volatility.BollingerBands(close, window=20, window_dev=2)
            bb_upper = _safe_last(bb.bollinger_hband())
            bb_lower = _safe_last(bb.bollinger_lband())
            bb_mid = _safe_last(bb.bollinger_mavg())
        else:
            rolling_mean = close.rolling(20).mean()
            rolling_std = close.rolling(20).std()
            bb_upper = _safe_last(rolling_mean + 2 * rolling_std)
            bb_lower = _safe_last(rolling_mean - 2 * rolling_std)
            bb_mid = _safe_last(rolling_mean)

        current_price = _safe_last(close)
        if all(v is not None for v in [bb_upper, bb_lower, bb_mid, current_price]):
            band_range = bb_upper - bb_lower  # type: ignore[operator]
            if band_range > 0:
                position = (current_price - bb_lower) / band_range  # type: ignore[operator]
                indicators["bb_position"] = round(position, 3)
                if position <= 0.25:
                    bb_score = 8.0
                    reasons.append(f"Price near lower Bollinger Band (position {position:.2f}) — oversold")
                elif position >= 0.75:
                    bb_score = 4.0
                    reasons.append(f"Price near upper Bollinger Band (position {position:.2f}) — extended")
                else:
                    bb_score = 6.0
                    reasons.append(f"Price in Bollinger Band midrange (position {position:.2f})")
            else:
                bb_score = 5.0
                reasons.append("Bollinger Band range too narrow")
        else:
            bb_score = 5.0
            reasons.append("Bollinger Band data unavailable")
    except Exception as exc:
        logger.debug("Bollinger calc failed for %s: %s", ticker, exc)
        bb_score = 5.0
        reasons.append("Bollinger calculation error")
    indicator_scores["bollinger"] = bb_score

    # --- MACD ---
    try:
        if TA_AVAILABLE:
            macd_ind = ta.trend.MACD(close)
            macd_line = macd_ind.macd()
            signal_line = macd_ind.macd_signal()
            macd_hist = macd_ind.macd_diff()
        else:
            ema12 = close.ewm(span=12, adjust=False).mean()
            ema26 = close.ewm(span=26, adjust=False).mean()
            macd_line = ema12 - ema26
            signal_line = macd_line.ewm(span=9, adjust=False).mean()
            macd_hist = macd_line - signal_line

        last_macd = _safe_last(macd_line)
        last_signal = _safe_last(signal_line)
        last_hist = _safe_last(macd_hist)

        if last_macd is not None and last_signal is not None and last_hist is not None:
            indicators["macd"] = round(last_macd, 4)
            indicators["macd_signal"] = round(last_signal, 4)
            indicators["macd_hist"] = round(last_hist, 4)
            if last_hist > 0 and last_macd > last_signal:
                macd_score = 8.0
                reasons.append("MACD bullish crossover")
            elif last_hist < 0 and last_macd < last_signal:
                macd_score = 4.0
                reasons.append("MACD bearish crossover")
            else:
                macd_score = 6.0
                reasons.append("MACD neutral")
        else:
            macd_score = 5.0
            reasons.append("MACD data unavailable")
    except Exception as exc:
        logger.debug("MACD calc failed for %s: %s", ticker, exc)
        macd_score = 5.0
        reasons.append("MACD calculation error")
    indicator_scores["macd"] = macd_score

    # --- Composite Technical Score ---
    all_scores = list(indicator_scores.values())
    total = sum(all_scores) / len(all_scores) if all_scores else 5.0

    return {
        "score": round(total, 2),
        "indicators": {**indicators, "sub_scores": indicator_scores},
        "reasoning": "; ".join(reasons),
    }
