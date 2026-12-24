"""Mocked unit tests for LeetCode GraphQL profile retrieval, retries, error handling, and cache fallback."""

from __future__ import annotations

import io
import json
import sys
import urllib.error
from pathlib import Path

import pytest

SCRIPTS_DIR = Path(__file__).resolve().parents[1] / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from http_utils import FetchError  # noqa: E402
from leetcode_profile import fetch_leetcode_profile, load_or_fetch_leetcode_profile  # noqa: E402


class _FakeResponse:
    def __init__(self, payload: dict | str, status: int = 200) -> None:
        self._body = payload if isinstance(payload, str) else json.dumps(payload)
        self.status = status

    def read(self) -> bytes:
        return self._body.encode("utf-8")

    def __enter__(self) -> "_FakeResponse":
        return self

    def __exit__(self, *args: object) -> None:
        return None


def _sample_graphql_payload() -> dict:
    return {
        "data": {
            "matchedUser": {
                "username": "Irfan_Shaikh16",
                "profile": {
                    "ranking": 123456,
                    "reputation": 5,
                    "userAvatar": "https://example.com/avatar.png",
                    "realName": "Irfan Shaikh",
                },
                "submitStatsGlobal": {
                    "acSubmissionNum": [
                        {"difficulty": "All", "count": 11, "submissions": 17},
                        {"difficulty": "Easy", "count": 7, "submissions": 10},
                        {"difficulty": "Medium", "count": 4, "submissions": 7},
                        {"difficulty": "Hard", "count": 0, "submissions": 0},
                    ]
                },
                "userCalendar": {
                    "activeYears": [2026],
                    "streak": 4,
                    "totalActiveDays": 11,
                    "submissionCalendar": json.dumps({"1798070400": 2, "1798156800": 1}),
                },
            },
            "userContestRanking": {
                "attendedContestsCount": 2,
                "rating": 1524.6,
                "globalRanking": 99000,
                "topPercentage": 28.5,
            },
            "recentAcSubmissionList": [
                {
                    "id": "101",
                    "title": "Reverse String",
                    "titleSlug": "reverse-string",
                    "timestamp": "1798156800",
                }
            ],
        }
    }


def test_leetcode_successful_retrieval() -> None:
    profile = fetch_leetcode_profile(
        username="Irfan_Shaikh16",
        opener=lambda req, timeout=15: _FakeResponse(_sample_graphql_payload()),
        sleep_fn=lambda _: None,
    )
    assert profile["username"] == "Irfan_Shaikh16"
    assert profile["total_solved"] == 11
    assert profile["easy_solved"] == 7
    assert profile["medium_solved"] == 4
    assert profile["hard_solved"] == 0
    assert profile["contest_rating"] == 1524.6
    assert profile["contest_attended_count"] == 2
    assert profile["current_streak"] == 4
    assert profile["total_active_days"] == 11
    assert len(profile["recent_accepted_submissions"]) == 1
    assert profile["sync_metadata"]["status"] == "live"


def test_leetcode_invalid_username_raises() -> None:
    payload = {"data": {"matchedUser": None}}
    with pytest.raises(FetchError, match="not found"):
        fetch_leetcode_profile(
            username="nonexistent_user_xyz",
            opener=lambda req, timeout=15: _FakeResponse(payload),
            sleep_fn=lambda _: None,
        )


def test_leetcode_missing_statistics_and_activity_handled_gracefully() -> None:
    payload = {
        "data": {
            "matchedUser": {
                "username": "Irfan_Shaikh16",
                "profile": {},
                "submitStatsGlobal": {"acSubmissionNum": []},
                "userCalendar": None,
            },
            "userContestRanking": None,
            "recentAcSubmissionList": None,
        }
    }
    profile = fetch_leetcode_profile(
        username="Irfan_Shaikh16",
        opener=lambda req, timeout=15: _FakeResponse(payload),
        sleep_fn=lambda _: None,
    )
    assert profile["total_solved"] is None
    assert profile["contest_rating"] is None
    assert profile["daily_activity"] == {}
    assert profile["recent_accepted_submissions"] == []


def test_leetcode_rate_limit_retries_with_exponential_backoff() -> None:
    calls = {"n": 0}
    sleeps: list[float] = []

    def flaky_opener(req, timeout=15):  # type: ignore[no-untyped-def]
        calls["n"] += 1
        if calls["n"] < 3:
            raise urllib.error.HTTPError(req.full_url, 429, "Too Many Requests", {}, io.BytesIO(b""))
        return _FakeResponse(_sample_graphql_payload())

    profile = fetch_leetcode_profile(
        username="Irfan_Shaikh16",
        max_retries=3,
        backoff_base=0.5,
        sleep_fn=sleeps.append,
        opener=flaky_opener,
    )
    assert calls["n"] == 3
    assert sleeps == [0.5, 1.0]
    assert profile["total_solved"] == 11


def test_leetcode_timeout_and_http_error_raise_fetch_error() -> None:
    def timeout_opener(req, timeout=15):  # type: ignore[no-untyped-def]
        raise TimeoutError("timed out")

    with pytest.raises(FetchError, match="timed out"):
        fetch_leetcode_profile(
            max_retries=2,
            sleep_fn=lambda _: None,
            opener=timeout_opener,
        )

    def http_500_opener(req, timeout=15):  # type: ignore[no-untyped-def]
        raise urllib.error.HTTPError(req.full_url, 500, "Server Error", {}, io.BytesIO(b""))

    with pytest.raises(FetchError, match="HTTP 500"):
        fetch_leetcode_profile(
            max_retries=2,
            sleep_fn=lambda _: None,
            opener=http_500_opener,
        )


def test_leetcode_malformed_response_raises_fetch_error() -> None:
    with pytest.raises(FetchError):
        fetch_leetcode_profile(
            max_retries=1,
            sleep_fn=lambda _: None,
            opener=lambda req, timeout=15: _FakeResponse("not-valid-json"),
        )

    with pytest.raises(FetchError, match="missing 'data'"):
        fetch_leetcode_profile(
            max_retries=1,
            sleep_fn=lambda _: None,
            opener=lambda req, timeout=15: _FakeResponse({"errors": ["bad query"]}),
        )


def test_leetcode_cache_fallback_preserves_valid_data(tmp_path: Path) -> None:
    cache_path = tmp_path / "leetcode-profile.json"
    # Initial live fetch populates cache
    first = load_or_fetch_leetcode_profile(
        cache_path=cache_path,
        username="Irfan_Shaikh16",
        fetch_live=True,
        sleep_fn=lambda _: None,
        opener=lambda req, timeout=15: _FakeResponse(_sample_graphql_payload()),
    )
    assert first is not None and first["total_solved"] == 11

    # Subsequent failure falls back to cached data without zeroing stats
    def failing_opener(req, timeout=15):  # type: ignore[no-untyped-def]
        raise urllib.error.URLError("network down")

    fallback = load_or_fetch_leetcode_profile(
        cache_path=cache_path,
        username="Irfan_Shaikh16",
        fetch_live=True,
        sleep_fn=lambda _: None,
        opener=failing_opener,
    )
    assert fallback is not None
    assert fallback["total_solved"] == 11
    assert fallback["source_status"] == "cached"
    assert fallback["sync_metadata"]["cache_status"] == "fallback"
    assert fallback["sync_metadata"]["is_stale"] is True
    assert "network down" in str(fallback["sync_metadata"]["last_error"])
