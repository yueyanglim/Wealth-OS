from __future__ import annotations

import random
import logging
from typing import Any

logger = logging.getLogger(__name__)

# TODO: Replace with real Claude API call when ANTHROPIC_API_KEY is set


def score_ai_synthesis(
    ticker: str,
    info: dict[str, Any],
    fundamental: dict[str, Any],
    technical: dict[str, Any],
    strategy: dict[str, Any],
) -> dict[str, Any]:
    """AI Synthesis scoring pillar — STUB implementation.

    When ANTHROPIC_API_KEY becomes available, replace this function body
    with a call to the Claude API that:
      1. Sends ticker, company info, and the three pillar summaries as context.
      2. Asks Claude to synthesise a confidence score (0-10) and 3-5 bullet points.
      3. Returns the structured response.

    # TODO: Replace with real Claude API call when ANTHROPIC_API_KEY is set

    Current stub logic:
      - Derives a score from the other three pillars with small random variation.
      - Returns canned bullet points that describe the quantitative picture.
    """
    f_score = fundamental.get("score", 5.0)
    t_score = technical.get("score", 5.0)
    s_score = strategy.get("score", 5.0)

    # Weighted blend mirroring the engine weights
    weighted = f_score * 0.40 + t_score * 0.35 + s_score * 0.25

    # Add a small deterministic jitter so the AI score feels independent
    # Seed on ticker so the same ticker always gets the same jitter
    rng = random.Random(hash(ticker) % (2 ** 32))
    jitter = rng.uniform(-0.5, 0.5)
    stub_score = max(0.0, min(10.0, weighted + jitter))

    company_name = info.get("name") or ticker
    sector = info.get("sector") or "Unknown"
    best_strategy = strategy.get("best_strategy", "value_investing").replace("_", " ").title()
    expected_return = strategy.get("expected_return_pct", 0.0)

    stub_bullets: list[str] = [
        "Data-driven analysis pending AI synthesis — score based on quantitative indicators only.",
        f"Fundamental health: {fundamental.get('reasoning', 'N/A')}",
        f"Technical picture: {technical.get('reasoning', 'N/A')}",
        f"Best strategy fit: {best_strategy} with ~{expected_return:.1f}% expected return.",
        f"{company_name} ({sector}) — AI narrative will be generated when Claude API is connected.",
    ]

    return {
        "score": round(stub_score, 2),
        "bullets": stub_bullets,
        "reasoning": (
            f"Stub AI score derived from fundamental ({f_score:.1f}×0.40) + "
            f"technical ({t_score:.1f}×0.35) + strategy ({s_score:.1f}×0.25) "
            f"+ jitter ({jitter:+.2f}) = {stub_score:.2f}"
        ),
        "ai_available": False,
    }
