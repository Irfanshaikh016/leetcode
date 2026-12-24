"""Validation and duplicate-integrity unit tests."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest

SCRIPTS_DIR = Path(__file__).resolve().parents[1] / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from scanner import merge_duplicate_records  # noqa: E402
from validator import ValidationError, validate_dataset  # noqa: E402


def _minimal_valid_dataset() -> dict:
    return {
        "metadata": {
            "generated_at": "2026-12-24T00:00:00+00:00",
            "github_username": "Irfanshaikh016",
            "repository_url": "https://github.com/Irfanshaikh016/leetcode",
            "schema_version": "1.0.0",
        },
        "summary": {
            "total_platform_solved": 1,
            "total_unique_concepts": 1,
            "leetcode_solved": 1,
            "gfg_solved": 0,
            "current_streak": 0,
            "longest_streak": 1,
            "total_active_days": 1,
            "total_submissions_tracked": 1,
        },
        "difficulty_distribution": [
            {"difficulty": "Easy", "solved": 1, "platform_total": None, "share_percentage": 100.0}
        ],
        "heatmap": {
            "start_date": "2026-01-01",
            "end_date": "2026-12-24",
            "days": [],
            "unknown_date_count": 0,
            "metrics": {},
        },
        "analytics": {"leetcode": {}, "geeksforgeeks": {}, "combined": {}},
        "problems": [
            {
                "id": "leetcode-1",
                "platform": "LeetCode",
                "problem_id": "1",
                "title": "Two Sum",
                "difficulty": "Easy",
                "language": "Python",
                "status": "Accepted",
                "submission_date": "2026-08-13",
                "activity_date_source": "git_commit",
                "solution_path": "1-two-sum/two-sum.py",
                "topics": ["Arrays"],
            }
        ],
    }


def test_validator_rejects_readme_as_gfg() -> None:
    ds = _minimal_valid_dataset()
    ds["problems"].append(
        {
            "id": "gfg-readme",
            "platform": "GeeksforGeeks",
            "problem_id": "readme",
            "title": "README",
            "difficulty": "Unknown",
            "language": "Unknown",
            "status": "Accepted",
            "submission_date": None,
            "activity_date_source": "unknown",
            "solution_path": "README.md",
            "topics": [],
        }
    )
    ds["summary"]["gfg_solved"] = 1
    ds["summary"]["total_platform_solved"] = 2

    with pytest.raises(ValidationError, match="README.md"):
        validate_dataset(ds)


def test_validator_rejects_date_with_unknown_source() -> None:
    ds = _minimal_valid_dataset()
    ds["problems"][0]["activity_date_source"] = "unknown"
    with pytest.raises(ValidationError, match="unknown source"):
        validate_dataset(ds)


def test_duplicate_records_merge_same_platform_problem_id() -> None:
    r1 = {
        "id": "gfg-two-sum",
        "platform": "GeeksforGeeks",
        "problem_id": "two-sum",
        "title": "Two Sum",
        "difficulty": "Unknown",
        "submissions": [{"index": 1, "status": "Correct"}],
        "solution_files": ["a.md"],
        "languages": ["Python"],
        "metadata_warnings": [],
    }
    r2 = {
        "id": "gfg-two-sum-copy",
        "platform": "GeeksforGeeks",
        "problem_id": "two-sum",
        "title": "Two Sum",
        "difficulty": "Easy",
        "submissions": [{"index": 2, "status": "Correct"}],
        "solution_files": ["b.md"],
        "languages": ["C++"],
        "metadata_warnings": [],
    }
    merged, count = merge_duplicate_records([r1, r2])
    assert count == 1
    assert len(merged) == 1
    assert merged[0]["accepted_solutions_count"] == 2
    assert merged[0]["difficulty"] == "Easy"
    assert merged[0]["languages"] == ["Python", "C++"]
