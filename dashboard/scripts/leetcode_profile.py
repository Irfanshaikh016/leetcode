"""Fetch and normalize public LeetCode profile statistics and activity via GraphQL."""

from __future__ import annotations

import json
import urllib.request
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Tuple
import time

from http_utils import FetchError, request_json_with_retry

DEFAULT_LEETCODE_USERNAME = "Irfan_Shaikh16"
LEETCODE_GRAPHQL_URL = "https://leetcode.com/graphql"

LEETCODE_PROFILE_QUERY = """
query getUserPublicProfile($username: String!, $year: Int) {
  matchedUser(username: $username) {
    username
    profile {
      ranking
      reputation
      userAvatar
      realName
      aboutMe
      school
      company
      countryName
    }
    submitStatsGlobal {
      acSubmissionNum {
        difficulty
        count
        submissions
      }
      totalSubmissionNum {
        difficulty
        count
        submissions
      }
    }
    userCalendar(year: $year) {
      activeYears
      streak
      totalActiveDays
      submissionCalendar
    }
  }
  userContestRanking(username: $username) {
    attendedContestsCount
    rating
    globalRanking
    totalParticipants
    topPercentage
  }
  recentAcSubmissionList(username: $username, limit: 15) {
    id
    title
    titleSlug
    timestamp
  }
}
""".strip()


def _compute_calendar_streaks(active_dates: List[str], reference_date: date) -> Tuple[int, int]:
    if not active_dates:
        return 0, 0
    parsed = sorted({date.fromisoformat(d) for d in active_dates})
    date_set = set(parsed)

    longest = 0
    run = 0
    prev: Optional[date] = None
    for d in parsed:
        if prev is not None and (d - prev).days == 1:
            run += 1
        else:
            run = 1
        longest = max(longest, run)
        prev = d

    current = 0
    cursor = reference_date
    if cursor not in date_set:
        yesterday = reference_date - timedelta(days=1)
        if yesterday in date_set:
            cursor = yesterday
        else:
            return 0, longest

    while cursor in date_set:
        current += 1
        cursor -= timedelta(days=1)

    return current, longest


def _parse_submission_calendar(raw_calendar: Any) -> Dict[str, int]:
    """Convert LeetCode epoch-second submissionCalendar JSON string/dict to YYYY-MM-DD counts."""
    if not raw_calendar:
        return {}
    if isinstance(raw_calendar, str):
        try:
            parsed = json.loads(raw_calendar)
        except json.JSONDecodeError:
            return {}
    elif isinstance(raw_calendar, dict):
        parsed = raw_calendar
    else:
        return {}

    daily: Dict[str, int] = defaultdict(int)
    for ts_key, count_val in parsed.items():
        try:
            ts_int = int(ts_key)
            cnt = int(count_val)
        except (TypeError, ValueError):
            continue
        if cnt <= 0:
            continue
        d_str = datetime.fromtimestamp(ts_int, tz=timezone.utc).date().isoformat()
        daily[d_str] += cnt
    return dict(sorted(daily.items()))


def _aggregate_periods(daily: Dict[str, int]) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    weekly: Dict[str, int] = defaultdict(int)
    monthly: Dict[str, int] = defaultdict(int)
    for d_str, cnt in daily.items():
        try:
            d_obj = date.fromisoformat(d_str)
        except ValueError:
            continue
        iso_year, iso_week, _ = d_obj.isocalendar()
        weekly[f"{iso_year}-W{iso_week:02d}"] += cnt
        monthly[d_obj.strftime("%Y-%m")] += cnt

    weekly_list = [{"period": k, "count": weekly[k]} for k in sorted(weekly.keys())]
    monthly_list = [{"period": k, "count": monthly[k]} for k in sorted(monthly.keys())]
    return weekly_list, monthly_list


def fetch_leetcode_profile(
    username: str = DEFAULT_LEETCODE_USERNAME,
    year: Optional[int] = None,
    timeout: int = 15,
    max_retries: int = 3,
    backoff_base: float = 1.0,
    sleep_fn: Callable[[float], None] = time.sleep,
    opener: Callable[..., Any] = urllib.request.urlopen,
) -> Dict[str, Any]:
    """Fetch public LeetCode profile, contest stats, calendar, and recent AC submissions."""
    target_year = year or datetime.now(timezone.utc).year
    now_iso = datetime.now(timezone.utc).isoformat(timespec="seconds")

    resp = request_json_with_retry(
        LEETCODE_GRAPHQL_URL,
        method="POST",
        payload={
            "query": LEETCODE_PROFILE_QUERY,
            "variables": {"username": username, "year": target_year},
        },
        headers={
            "Referer": "https://leetcode.com",
            "Origin": "https://leetcode.com",
        },
        timeout=timeout,
        max_retries=max_retries,
        backoff_base=backoff_base,
        sleep_fn=sleep_fn,
        opener=opener,
    )

    data = resp.get("data")
    if not isinstance(data, dict):
        raise FetchError(f"Malformed LeetCode GraphQL response: missing 'data' ({resp.get('errors')})")

    matched_user = data.get("matchedUser")
    if not isinstance(matched_user, dict):
        raise FetchError(f"LeetCode user '{username}' not found or profile unavailable")

    profile_info = matched_user.get("profile") or {}
    submit_stats = matched_user.get("submitStatsGlobal") or {}
    ac_nums = submit_stats.get("acSubmissionNum") or []

    difficulty_counts: Dict[str, Optional[int]] = {
        "All": None,
        "Easy": None,
        "Medium": None,
        "Hard": None,
    }
    total_ac_submissions: Optional[int] = None
    for entry in ac_nums:
        if not isinstance(entry, dict):
            continue
        diff_name = entry.get("difficulty")
        if diff_name in difficulty_counts and isinstance(entry.get("count"), (int, float)):
            difficulty_counts[diff_name] = int(entry["count"])
        if diff_name == "All" and isinstance(entry.get("submissions"), (int, float)):
            total_ac_submissions = int(entry["submissions"])

    calendar = matched_user.get("userCalendar") or {}
    daily_activity = _parse_submission_calendar(calendar.get("submissionCalendar"))
    weekly_activity, monthly_activity = _aggregate_periods(daily_activity)

    computed_curr, computed_long = _compute_calendar_streaks(
        list(daily_activity.keys()),
        datetime.now(timezone.utc).date(),
    )

    streak_val = calendar.get("streak")
    current_streak = int(streak_val) if isinstance(streak_val, (int, float)) else computed_curr
    total_active_days_val = calendar.get("totalActiveDays")
    total_active_days = (
        int(total_active_days_val)
        if isinstance(total_active_days_val, (int, float))
        else len(daily_activity)
    )

    contest = data.get("userContestRanking")
    contest_rating: Optional[float] = None
    contest_global_rank: Optional[int] = None
    contest_attended: Optional[int] = None
    contest_top_pct: Optional[float] = None
    if isinstance(contest, dict):
        if isinstance(contest.get("rating"), (int, float)):
            contest_rating = round(float(contest["rating"]), 1)
        if isinstance(contest.get("globalRanking"), (int, float)):
            contest_global_rank = int(contest["globalRanking"])
        if isinstance(contest.get("attendedContestsCount"), (int, float)):
            contest_attended = int(contest["attendedContestsCount"])
        if isinstance(contest.get("topPercentage"), (int, float)):
            contest_top_pct = round(float(contest["topPercentage"]), 2)

    recent_raw = data.get("recentAcSubmissionList") or []
    recent_submissions: List[Dict[str, Any]] = []
    for item in recent_raw:
        if not isinstance(item, dict):
            continue
        title = str(item.get("title") or "").strip()
        slug = str(item.get("titleSlug") or "").strip()
        if not title or not slug:
            continue
        ts_raw = item.get("timestamp")
        submitted_at: Optional[str] = None
        date_str: Optional[str] = None
        try:
            if ts_raw is not None:
                dt = datetime.fromtimestamp(int(ts_raw), tz=timezone.utc)
                submitted_at = dt.isoformat(timespec="seconds")
                date_str = dt.date().isoformat()
        except (TypeError, ValueError):
            pass

        recent_submissions.append(
            {
                "id": str(item.get("id") or slug),
                "title": title,
                "slug": slug,
                "submitted_at": submitted_at,
                "date": date_str,
                "question_url": f"https://leetcode.com/problems/{slug}",
            }
        )

    global_ranking = profile_info.get("ranking")
    reputation = profile_info.get("reputation")

    return {
        "username": matched_user.get("username") or username,
        "real_name": profile_info.get("realName") or username,
        "profile_url": f"https://leetcode.com/u/{username}/",
        "avatar_url": profile_info.get("userAvatar"),
        "total_solved": difficulty_counts["All"],
        "easy_solved": difficulty_counts["Easy"],
        "medium_solved": difficulty_counts["Medium"],
        "hard_solved": difficulty_counts["Hard"],
        "total_ac_submissions": total_ac_submissions,
        "global_ranking": int(global_ranking) if isinstance(global_ranking, (int, float)) else None,
        "reputation": int(reputation) if isinstance(reputation, (int, float)) else None,
        "contest_rating": contest_rating,
        "contest_global_ranking": contest_global_rank,
        "contest_attended_count": contest_attended,
        "contest_top_percentage": contest_top_pct,
        "active_years": calendar.get("activeYears") or [],
        "current_streak": current_streak,
        "longest_streak": computed_long,
        "total_active_days": total_active_days,
        "calendar_year": target_year,
        "daily_activity": daily_activity,
        "weekly_activity": weekly_activity,
        "monthly_activity": monthly_activity,
        "recent_accepted_submissions": recent_submissions,
        "fetched_at": now_iso,
        "source_status": "live",
        "sync_metadata": {
            "source": "LeetCode",
            "last_attempted_at": now_iso,
            "last_successful_at": now_iso,
            "status": "live",
            "last_error": None,
            "cache_status": "fresh",
            "is_stale": False,
        },
    }


def load_or_fetch_leetcode_profile(
    cache_path: Path,
    username: str = DEFAULT_LEETCODE_USERNAME,
    fetch_live: bool = True,
    year: Optional[int] = None,
    sleep_fn: Callable[[float], None] = time.sleep,
    opener: Callable[..., Any] = urllib.request.urlopen,
) -> Optional[Dict[str, Any]]:
    """Fetch live LeetCode profile and persist cache; preserve valid cache on failure."""
    existing_cached: Optional[Dict[str, Any]] = None
    if cache_path.is_file():
        try:
            existing_cached = json.loads(cache_path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            existing_cached = None

    attempt_iso = datetime.now(timezone.utc).isoformat(timespec="seconds")
    if fetch_live:
        try:
            profile = fetch_leetcode_profile(
                username=username,
                year=year,
                sleep_fn=sleep_fn,
                opener=opener,
            )
            if existing_cached:
                old_cmp = json.loads(json.dumps(existing_cached))
                new_cmp = json.loads(json.dumps(profile))
                for obj in (old_cmp, new_cmp):
                    obj.pop("fetched_at", None)
                    obj.pop("source_status", None)
                    obj.pop("sync_metadata", None)
                if old_cmp == new_cmp and existing_cached.get("fetched_at"):
                    profile["fetched_at"] = existing_cached["fetched_at"]
                    profile["sync_metadata"]["last_attempted_at"] = existing_cached.get(
                        "sync_metadata", {}
                    ).get("last_attempted_at", existing_cached["fetched_at"])
                    profile["sync_metadata"]["last_successful_at"] = existing_cached["fetched_at"]
                    return profile

            cache_path.parent.mkdir(parents=True, exist_ok=True)
            cache_path.write_text(json.dumps(profile, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
            return profile
        except FetchError as exc:
            if existing_cached:
                last_ok = existing_cached.get("sync_metadata", {}).get(
                    "last_successful_at", existing_cached.get("fetched_at")
                )
                existing_cached["source_status"] = "cached"
                existing_cached["sync_metadata"] = {
                    "source": "LeetCode",
                    "last_attempted_at": attempt_iso,
                    "last_successful_at": last_ok,
                    "status": "cached",
                    "last_error": str(exc),
                    "cache_status": "fallback",
                    "is_stale": True,
                }
                return existing_cached
            return {
                "username": username,
                "real_name": username,
                "profile_url": f"https://leetcode.com/u/{username}/",
                "avatar_url": None,
                "total_solved": None,
                "easy_solved": None,
                "medium_solved": None,
                "hard_solved": None,
                "total_ac_submissions": None,
                "global_ranking": None,
                "reputation": None,
                "contest_rating": None,
                "contest_global_ranking": None,
                "contest_attended_count": None,
                "contest_top_percentage": None,
                "active_years": [],
                "current_streak": None,
                "longest_streak": None,
                "total_active_days": None,
                "calendar_year": year or datetime.now(timezone.utc).year,
                "daily_activity": {},
                "weekly_activity": [],
                "monthly_activity": [],
                "recent_accepted_submissions": [],
                "fetched_at": None,
                "source_status": "unavailable",
                "sync_metadata": {
                    "source": "LeetCode",
                    "last_attempted_at": attempt_iso,
                    "last_successful_at": None,
                    "status": "error",
                    "last_error": str(exc),
                    "cache_status": "none",
                    "is_stale": True,
                },
            }

    if existing_cached:
        last_ok = existing_cached.get("sync_metadata", {}).get(
            "last_successful_at", existing_cached.get("fetched_at")
        )
        existing_cached["source_status"] = "cached"
        existing_cached["sync_metadata"] = {
            "source": "LeetCode",
            "last_attempted_at": last_ok or attempt_iso,
            "last_successful_at": last_ok,
            "status": "cached",
            "last_error": None,
            "cache_status": "fresh" if last_ok else "none",
            "is_stale": False,
        }
        return existing_cached

    return None
