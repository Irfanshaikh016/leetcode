"""Mocked unit tests for GeeksforGeeks profile retrieval, matching, false-match prevention, and caching."""

from __future__ import annotations

import json
import sys
import urllib.error
from datetime import date
from pathlib import Path

import pytest

SCRIPTS_DIR = Path(__file__).resolve().parents[1] / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from gfg_profile import fetch_gfg_profile, load_or_fetch_gfg_profile, normalize_gfg_slug  # noqa: E402
from http_utils import FetchError  # noqa: E402
from scanner import scan_repository  # noqa: E402


class _FakeResponse:
    def __init__(self, payload: dict) -> None:
        self._body = json.dumps(payload)
        self.status = 200

    def read(self) -> bytes:
        return self._body.encode("utf-8")

    def __enter__(self) -> "_FakeResponse":
        return self

    def __exit__(self, *args: object) -> None:
        return None


def _mock_gfg_opener(req, timeout=15):  # type: ignore[no-untyped-def]
    url = req.full_url
    if "user-profile-info" in url:
        return _FakeResponse(
            {
                "data": {
                    "name": "Irfan Shaikh",
                    "score": 17,
                    "monthly_score": 17,
                    "total_problems_solved": 2,
                    "institute_rank": "42",
                    "pod_solved_current_streak": 1,
                    "pod_solved_longest_streak": 3,
                    "pod_correct_submissions_count": 2,
                    "total_articles_published": 0,
                }
            }
        )
    body = json.loads(req.data.decode("utf-8"))
    if body.get("requestType") == "getYearwiseUserSubmissions":
        return _FakeResponse({"result": {"2026-12-24": 2}})
    return _FakeResponse(
        {
            "result": {
                "Easy": {
                    "700889": {
                        "slug": "reverse-an-array",
                        "pname": "Reverse Array",
                        "lang": "python3",
                        "user_subtime": "2026-12-24 20:10:30",
                    }
                },
                "Medium": {
                    "701939": {
                        "slug": "container-with-most-water0535",
                        "pname": "Container With Most Water",
                        "lang": "python3",
                        "user_subtime": "2026-12-14 17:43:47",
                    }
                },
            }
        }
    )


def test_gfg_successful_retrieval() -> None:
    profile = fetch_gfg_profile(
        handle="irfanshaikh016",
        year=2026,
        opener=_mock_gfg_opener,
        sleep_fn=lambda _: None,
    )
    assert profile["handle"] == "irfanshaikh016"
    assert profile["coding_score"] == 17
    assert profile["total_problems_solved"] == 2
    assert profile["institute_rank"] == "42"
    assert profile["difficulty_counts"]["Easy"] == 1
    assert profile["difficulty_counts"]["Medium"] == 1
    assert profile["sync_metadata"]["status"] == "live"


def test_gfg_invalid_profile_raises() -> None:
    def empty_opener(req, timeout=15):  # type: ignore[no-untyped-def]
        return _FakeResponse({"data": None})

    with pytest.raises(FetchError, match="not found"):
        fetch_gfg_profile(handle="invalid_handle", opener=empty_opener, sleep_fn=lambda _: None)


def test_gfg_missing_statistics_handled_without_zeroing() -> None:
    def sparse_opener(req, timeout=15):  # type: ignore[no-untyped-def]
        if "user-profile-info" in req.full_url:
            return _FakeResponse({"data": {"name": "Sparse User"}})
        return _FakeResponse({"result": {}})

    profile = fetch_gfg_profile(handle="sparse", opener=sparse_opener, sleep_fn=lambda _: None)
    assert profile["coding_score"] is None
    assert profile["institute_rank"] is None
    assert profile["potd_current_streak"] is None


def test_gfg_slug_normalization_and_false_match_prevention(tmp_path: Path) -> None:
    assert (
        normalize_gfg_slug("https://www.geeksforgeeks.org/problems/reverse-an-array/1?utm_source=chatgpt.com")
        == "reverse-an-array"
    )

    # Repo has a problem with same title as a different GFG slug — must NOT false-match
    (tmp_path / "Custom Water.md").write_text(
        "## 01. Container With Most Water\n"
        "[Question Link](https://www.geeksforgeeks.org/problems/different-water-slug/1)\n"
        "#### Solution 1 (Python)\n"
        "- **Submitted:** 2026-12-14 17:43:47\n"
        "- **Status:** Correct\n"
        "- **Marks:** 2\n"
        "```python\npass\n```\n",
        encoding="utf-8",
    )

    profile = fetch_gfg_profile(handle="irfanshaikh016", opener=_mock_gfg_opener, sleep_fn=lambda _: None)
    dataset = scan_repository(tmp_path, reference_date=date(2026, 12, 24), gfg_profile=profile)

    repo_prob = dataset["problems"][0]
    assert repo_prob["difficulty"] == "Unknown"  # Conflicting slug prevented false match!
    water_entry = next(
        p for p in dataset["gfg_profile"]["solved_problems"] if p["slug"] == "container-with-most-water0535"
    )
    assert water_entry["in_repository"] is False


def test_gfg_api_failure_preserves_cached_data(tmp_path: Path) -> None:
    cache_path = tmp_path / "gfg-profile.json"
    first = load_or_fetch_gfg_profile(
        cache_path=cache_path,
        handle="irfanshaikh016",
        fetch_live=True,
        sleep_fn=lambda _: None,
        opener=_mock_gfg_opener,
    )
    assert first is not None and first["coding_score"] == 17

    def failing_opener(req, timeout=15):  # type: ignore[no-untyped-def]
        raise urllib.error.URLError("timeout")

    fallback = load_or_fetch_gfg_profile(
        cache_path=cache_path,
        handle="irfanshaikh016",
        fetch_live=True,
        sleep_fn=lambda _: None,
        opener=failing_opener,
    )
    assert fallback is not None
    assert fallback["coding_score"] == 17
    assert fallback["source_status"] == "cached"
    assert fallback["sync_metadata"]["cache_status"] == "fallback"
    assert fallback["sync_metadata"]["is_stale"] is True
