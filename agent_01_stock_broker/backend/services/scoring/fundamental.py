from __future__ import annotations

import logging
from typing import Any

logger = logging.getLogger(__name__)


def score_fundamental(ticker: str, info: dict[str, Any]) -> dict[str, Any]:
    """Score a stock on fundamental factors.

    Computes four sub-scores (0-10):
      - pe_score: based on P/E ratio
      - eps_score: positive/negative EPS
      - dividend_score: dividend yield bracket
      - stability_score: beta (volatility proxy)

    Returns {score, sub_scores, reasoning}.
    """
    sub_scores: dict[str, float] = {}
    reasons: list[str] = []

    # --- P/E Score ---
    pe = info.get("pe_ratio")
    if pe is None:
        pe_score = 5.0
        reasons.append("P/E data unavailable (neutral 5)")
    elif pe < 0:
        pe_score = 2.0
        reasons.append(f"Negative P/E ({pe:.1f}) signals losses")
    elif pe < 15:
        pe_score = 9.0
        reasons.append(f"Low P/E ({pe:.1f}) — attractively valued")
    elif pe <= 20:
        pe_score = 7.0
        reasons.append(f"Reasonable P/E ({pe:.1f})")
    elif pe <= 30:
        pe_score = 5.0
        reasons.append(f"Moderate P/E ({pe:.1f})")
    else:
        pe_score = 2.0
        reasons.append(f"High P/E ({pe:.1f}) — growth premium priced in")
    sub_scores["pe_score"] = pe_score

    # --- EPS Score ---
    eps = info.get("eps")
    if eps is None:
        eps_score = 5.0
        reasons.append("EPS data unavailable (neutral 5)")
    elif eps > 0:
        eps_score = 8.0
        reasons.append(f"Positive EPS ({eps:.2f}) — profitable")
    else:
        eps_score = 2.0
        reasons.append(f"Negative EPS ({eps:.2f}) — unprofitable")
    sub_scores["eps_score"] = eps_score

    # --- Dividend Yield Score ---
    div_yield = info.get("dividend_yield")
    if div_yield is None:
        div_score = 3.0
        reasons.append("No dividend yield data")
    else:
        # yfinance returns decimal (e.g. 0.03 = 3%)
        yield_pct = div_yield * 100 if div_yield < 1 else div_yield
        if yield_pct == 0:
            div_score = 3.0
            reasons.append("No dividend paid")
        elif 1 <= yield_pct < 3:
            div_score = 6.0
            reasons.append(f"Modest dividend yield ({yield_pct:.1f}%)")
        elif 3 <= yield_pct <= 6:
            div_score = 9.0
            reasons.append(f"Attractive dividend yield ({yield_pct:.1f}%)")
        else:
            # > 6% can signal stress / dividend trap
            div_score = 5.0
            reasons.append(f"Very high yield ({yield_pct:.1f}%) — verify sustainability")
    sub_scores["dividend_score"] = div_score

    # --- Stability Score (Beta) ---
    beta = info.get("beta")
    if beta is None:
        stability_score = 5.0
        reasons.append("Beta data unavailable (neutral 5)")
    elif beta < 0.8:
        stability_score = 9.0
        reasons.append(f"Low beta ({beta:.2f}) — stable, defensive stock")
    elif beta <= 1.2:
        stability_score = 7.0
        reasons.append(f"Moderate beta ({beta:.2f}) — market-like volatility")
    else:
        stability_score = 4.0
        reasons.append(f"High beta ({beta:.2f}) — volatile relative to market")
    sub_scores["stability_score"] = stability_score

    # --- Composite Fundamental Score ---
    total = (pe_score + eps_score + div_score + stability_score) / 4.0

    return {
        "score": round(total, 2),
        "sub_scores": sub_scores,
        "reasoning": "; ".join(reasons),
    }
