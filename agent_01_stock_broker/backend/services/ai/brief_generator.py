from __future__ import annotations

import logging
from typing import Any

from models.scoring import ScoreSnapshot

logger = logging.getLogger(__name__)

# TODO: Replace with Claude API call when ANTHROPIC_API_KEY is set


def generate_daily_brief(
    top_idea: ScoreSnapshot | None,
    alerts: list[dict[str, Any]],
    portfolio_summary: dict[str, Any],
) -> str:
    """Generate a daily brief text from portfolio data.

    STUB: Formats a template string using the actual data.
    When ANTHROPIC_API_KEY is available, replace with a Claude API call that
    takes this same data and returns a richer, contextualised narrative.

    # TODO: Replace with Claude API call when ANTHROPIC_API_KEY is set
    """
    try:
        change_myr = portfolio_summary.get("total_return_myr", 0.0)
        current_value = portfolio_summary.get("current_value_myr", 0.0)
        direction = "up" if change_myr >= 0 else "down"
        change_abs = abs(change_myr)

        # Portfolio sentence
        portfolio_sentence = (
            f"Your portfolio is {direction} MYR {change_abs:,.2f} "
            f"(total value: MYR {current_value:,.2f})."
        )

        # Top idea sentence
        if top_idea is not None:
            idea_sentence = (
                f"Top idea today: {top_idea.ticker} — "
                f"{top_idea.strategy_type.replace('_', ' ').title()} strategy, "
                f"probability {top_idea.probability:.0%}, "
                f"expected return ~{top_idea.expected_return_pct:.1f}%."
            )
        else:
            idea_sentence = "No high-conviction ideas identified in today's scan."

        # Alert sentence
        if alerts:
            alert_count = len(alerts)
            alert_sentence = f"You have {alert_count} alert{'s' if alert_count > 1 else ''} requiring attention."
        else:
            alert_sentence = "All clear — no urgent alerts."

        brief = (
            f"Market session complete. "
            f"{portfolio_sentence} "
            f"{idea_sentence} "
            f"{alert_sentence}"
        )
        return brief

    except Exception as exc:
        logger.error("generate_daily_brief failed: %s", exc)
        return "Market session complete. Brief generation encountered an error — check logs."
