"""Validation utilities for the unified DSA dataset."""

from __future__ import annotations

import re
from typing import Any, Dict, List

VALID_PLATFORMS = {"LeetCode", "GeeksforGeeks"}
VALID_DIFFICULTIES = {"Easy", "Medium", "Hard", "Unknown"}
VALID_ACTIVITY_SOURCES = {"verified_submission", "git_commit", "unknown"}
ISO_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


class ValidationError(Exception):
    """Raised when generated DSA dataset fails integrity validation."""


def validate_dataset(dataset: Dict[str, Any]) -> List[str]:
    """Validate structure, counts, duplicate invariants, and metadata integrity.

    Returns a list of non-fatal warnings. Raises ValidationError on structural/integrity errors.
    """
    errors: List[str] = []
    warnings: List[str] = []

    for key in ("metadata", "summary", "difficulty_distribution", "heatmap", "analytics", "problems"):
        if key not in dataset:
            errors.append(f"Missing top-level key: {key}")

    if errors:
        raise ValidationError("; ".join(errors))

    problems = dataset["problems"]
    if not isinstance(problems, list):
        raise ValidationError("'problems' must be a list")

    seen_ids = set()
    seen_platform_keys = set()

    for idx, prob in enumerate(problems):
        pid = prob.get("id")
        if not pid or not isinstance(pid, str):
            errors.append(f"Problem[{idx}] missing string 'id'")
        elif pid in seen_ids:
            errors.append(f"Duplicate record id: {pid}")
        seen_ids.add(pid)

        platform = prob.get("platform")
        if platform not in VALID_PLATFORMS:
            errors.append(f"Problem[{idx}] invalid platform: {platform}")

        p_key = (platform, str(prob.get("problem_id", "")).lower())
        if p_key in seen_platform_keys:
            errors.append(f"Duplicate platform+problem_id detected: {p_key}")
        seen_platform_keys.add(p_key)

        if not prob.get("title"):
            errors.append(f"Problem[{idx}] missing title")

        diff = prob.get("difficulty")
        if diff not in VALID_DIFFICULTIES:
            errors.append(f"Problem[{idx}] invalid difficulty: {diff}")

        source = prob.get("activity_date_source")
        if source not in VALID_ACTIVITY_SOURCES:
            errors.append(f"Problem[{idx}] invalid activity_date_source: {source}")

        sub_date = prob.get("submission_date")
        if sub_date is not None and not ISO_DATE_RE.match(str(sub_date)):
            errors.append(f"Problem[{idx}] invalid submission_date format: {sub_date}")

        if source == "unknown" and sub_date is not None:
            errors.append(f"Problem[{idx}] has submission_date despite unknown source")

        sol_path = str(prob.get("solution_path", ""))
        if platform == "GeeksforGeeks" and sol_path.lower() == "readme.md":
            errors.append("Root README.md must never be classified as a GeeksforGeeks problem")

        if prob.get("metadata_warnings"):
            for w in prob["metadata_warnings"]:
                warnings.append(f"{prob.get('id')}: {w}")

    # Verify summary consistency
    summary = dataset["summary"]
    lc_count = sum(1 for p in problems if p["platform"] == "LeetCode" and p["status"] != "Incomplete")
    gfg_count = sum(1 for p in problems if p["platform"] == "GeeksforGeeks" and p["status"] != "Incomplete")

    if summary.get("leetcode_solved") != lc_count:
        errors.append(f"Summary leetcode_solved ({summary.get('leetcode_solved')}) != actual ({lc_count})")
    if summary.get("gfg_solved") != gfg_count:
        errors.append(f"Summary gfg_solved ({summary.get('gfg_solved')}) != actual ({gfg_count})")
    if summary.get("total_platform_solved") != lc_count + gfg_count:
        errors.append("Summary total_platform_solved mismatch")

    sync = dataset.get("synchronization")
    if sync is not None:
        if not isinstance(sync, dict):
            errors.append("'synchronization' must be an object when present")
        else:
            for src_key in ("github_repository", "leetcode_profile", "gfg_profile"):
                if src_key not in sync or not isinstance(sync[src_key], dict):
                    errors.append(f"synchronization.{src_key} missing or invalid")

    if errors:
        raise ValidationError("; ".join(errors))

    return warnings
