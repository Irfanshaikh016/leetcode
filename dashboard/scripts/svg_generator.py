"""Generate a dark-themed SVG summary card directly from the unified DSA dataset."""

from __future__ import annotations

import html
from typing import Any, Dict


def generate_summary_svg(dataset: Dict[str, Any]) -> str:
    """Render an SVG dashboard preview card using dynamically computed repository stats."""
    meta = dataset["metadata"]
    summary = dataset["summary"]
    diff_list = dataset["difficulty_distribution"]

    display_name = html.escape(str(meta.get("display_name", "Irfan_Shaikh016")))
    generated_date = html.escape(str(meta.get("generated_at", ""))[:10])

    total_solved = int(summary["total_platform_solved"])
    unique_concepts = int(summary["total_unique_concepts"])
    lc_solved = int(summary["leetcode_solved"])
    gfg_solved = int(summary["gfg_solved"])
    gfg_marks = summary.get("gfg_marks_earned", 0)
    active_days = int(summary["total_active_days"])
    longest_streak = int(summary["longest_streak"])
    total_subs = int(summary["total_submissions_tracked"])

    diff_map = {item["difficulty"]: item for item in diff_list}
    bar_specs = [
        ("Easy", "#22C55E", diff_map.get("Easy", {"solved": 0, "share_percentage": 0.0})),
        ("Medium", "#F59E0B", diff_map.get("Medium", {"solved": 0, "share_percentage": 0.0})),
        ("Hard", "#EF4444", diff_map.get("Hard", {"solved": 0, "share_percentage": 0.0})),
        ("Unknown", "#737373", diff_map.get("Unknown", {"solved": 0, "share_percentage": 0.0})),
    ]

    bars_svg_parts = []
    y_pos = 214
    track_width = 270.0
    for label, color, info in bar_specs:
        solved_c = int(info.get("solved", 0))
        pct = float(info.get("share_percentage", 0.0))
        fill_w = max(0.0, min(track_width, (pct / 100.0) * track_width))
        bars_svg_parts.append(
            f"""
  <text x="380" y="{y_pos}" fill="#D4D4D4" font-size="12" font-family="Inter, Segoe UI, sans-serif" font-weight="600">{label}</text>
  <text x="760" y="{y_pos}" text-anchor="end" fill="#A3A3A3" font-size="11.5" font-family="JetBrains Mono, Consolas, monospace">{solved_c} solved ({pct:.1f}%)</text>
  <rect x="490" y="{y_pos - 10}" width="{track_width:.0f}" height="10" rx="5" fill="#0D0D0D" stroke="#262626" stroke-width="1"/>
  <rect x="490" y="{y_pos - 10}" width="{fill_w:.1f}" height="10" rx="5" fill="{color}"/>"""
        )
        y_pos += 32

    bars_svg = "\n".join(bars_svg_parts)

    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="800" height="350" viewBox="0 0 800 350" fill="none" role="img" aria-label="Unified DSA Progress Dashboard Preview">
  <rect width="800" height="350" rx="16" fill="#0D0D0D" stroke="#262626" stroke-width="1.5"/>

  <!-- Header -->
  <rect x="20" y="20" width="760" height="64" rx="12" fill="#171717" stroke="#262626" stroke-width="1"/>
  <circle cx="46" cy="52" r="14" fill="#0D0D0D" stroke="#22C55E" stroke-width="1.5"/>
  <path d="M40 48 L45 52 L40 56 M47 56 L52 56" stroke="#22C55E" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="72" y="47" fill="#F5F5F5" font-size="16" font-weight="700" font-family="Inter, Segoe UI, sans-serif">DSA Progress Dashboard — {display_name}</text>
  <text x="72" y="67" fill="#A3A3A3" font-size="12" font-family="Inter, Segoe UI, sans-serif">Unified LeetCode &amp; GeeksforGeeks Repository Analytics</text>
  <rect x="615" y="37" width="148" height="30" rx="8" fill="#0D0D0D" stroke="#262626"/>
  <circle cx="631" cy="52" r="4" fill="#22C55E"/>
  <text x="642" y="56" fill="#D4D4D4" font-size="11" font-family="JetBrains Mono, Consolas, monospace">Synced {generated_date}</text>

  <!-- 4 Top Stat Cards -->
  <rect x="20" y="98" width="178" height="72" rx="12" fill="#171717" stroke="#262626"/>
  <text x="34" y="120" fill="#A3A3A3" font-size="11" font-weight="600" font-family="Inter, Segoe UI, sans-serif">PLATFORM SOLVED</text>
  <text x="34" y="150" fill="#22C55E" font-size="26" font-weight="700" font-family="JetBrains Mono, Consolas, monospace">{total_solved}</text>
  <text x="90" y="150" fill="#737373" font-size="11" font-family="Inter, Segoe UI, sans-serif">{total_subs} submissions</text>

  <rect x="214" y="98" width="178" height="72" rx="12" fill="#171717" stroke="#262626"/>
  <text x="228" y="120" fill="#A3A3A3" font-size="11" font-weight="600" font-family="Inter, Segoe UI, sans-serif">UNIQUE CONCEPTS</text>
  <text x="228" y="150" fill="#F5F5F5" font-size="26" font-weight="700" font-family="JetBrains Mono, Consolas, monospace">{unique_concepts}</text>
  <text x="284" y="150" fill="#737373" font-size="11" font-family="Inter, Segoe UI, sans-serif">deduplicated</text>

  <rect x="408" y="98" width="178" height="72" rx="12" fill="#171717" stroke="#262626"/>
  <text x="422" y="120" fill="#A3A3A3" font-size="11" font-weight="600" font-family="Inter, Segoe UI, sans-serif">LEETCODE</text>
  <text x="422" y="150" fill="#F59E0B" font-size="26" font-weight="700" font-family="JetBrains Mono, Consolas, monospace">{lc_solved}</text>
  <text x="466" y="150" fill="#737373" font-size="11" font-family="Inter, Segoe UI, sans-serif">problems</text>

  <rect x="602" y="98" width="178" height="72" rx="12" fill="#171717" stroke="#262626"/>
  <text x="616" y="120" fill="#A3A3A3" font-size="11" font-weight="600" font-family="Inter, Segoe UI, sans-serif">GEEKSFORGEEKS</text>
  <text x="616" y="150" fill="#22C55E" font-size="26" font-weight="700" font-family="JetBrains Mono, Consolas, monospace">{gfg_solved}</text>
  <text x="660" y="150" fill="#737373" font-size="11" font-family="Inter, Segoe UI, sans-serif">{gfg_marks} marks</text>

  <!-- Left Bottom Card: Activity Summary -->
  <rect x="20" y="184" width="330" height="146" rx="12" fill="#171717" stroke="#262626"/>
  <text x="36" y="210" fill="#F5F5F5" font-size="13.5" font-weight="700" font-family="Inter, Segoe UI, sans-serif">Activity &amp; Streak Summary</text>
  <text x="36" y="242" fill="#A3A3A3" font-size="12" font-family="Inter, Segoe UI, sans-serif">Total Active Days</text>
  <text x="330" y="242" text-anchor="end" fill="#22C55E" font-size="14" font-weight="700" font-family="JetBrains Mono, Consolas, monospace">{active_days} days</text>
  <text x="36" y="272" fill="#A3A3A3" font-size="12" font-family="Inter, Segoe UI, sans-serif">Longest Streak</text>
  <text x="330" y="272" text-anchor="end" fill="#F59E0B" font-size="14" font-weight="700" font-family="JetBrains Mono, Consolas, monospace">{longest_streak} days</text>
  <text x="36" y="302" fill="#A3A3A3" font-size="12" font-family="Inter, Segoe UI, sans-serif">Interactive Dashboard</text>
  <text x="330" y="302" text-anchor="end" fill="#D4D4D4" font-size="11" font-family="JetBrains Mono, Consolas, monospace">irfanshaikh016.github.io/leetcode</text>

  <!-- Right Bottom Card: Difficulty Distribution -->
  <rect x="364" y="184" width="416" height="146" rx="12" fill="#171717" stroke="#262626"/>
{bars_svg}
</svg>
"""
