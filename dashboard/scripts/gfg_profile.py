"""Fetch and normalize public GeeksforGeeks profile metrics and activity for a handle."""

from __future__ import annotations

import json
import re
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional

from http_utils import FetchError, request_json_with_retry

DEFAULT_GFG_HANDLE = "irfanshaikh016"
GFG_PROFILE_INFO_URL = "https://authapi.geeksforgeeks.org/api-get/user-profile-info/?handle={handle}"
GFG_SUBMISSIONS_URL = "https://practiceapi.geeksforgeeks.org/api/v1/user/problems/submissions/"

DIFFICULTY_ORDER = ("School", "Basic", "Easy", "Medium", "Hard")


def normalize_gfg_language(raw: Optional[str]) -> str:
    if not raw:
        return "Unknown"
    mapping = {
        "python3": "Python",
        "python": "Python",
        "cpp": "C++",
        "c++": "C++",
        "c": "C",
        "java": "Java",
        "javascript": "JavaScript",
        "js": "JavaScript",
    }
    return mapping.get(raw.strip().lower(), raw.strip().title())


def map_gfg_to_unified_difficulty(raw_diff: str) -> str:
    if raw_diff in {"School", "Basic", "Easy"}:
        return "Easy"
    if raw_diff == "Medium":
        return "Medium"
    if raw_diff == "Hard":
        return "Hard"
    return "Unknown"


def normalize_gfg_slug(raw_slug: str) -> str:
    """Normalize a GFG slug or URL path fragment for reliable matching."""
    cleaned = raw_slug.strip().lower()
    cleaned = re.sub(r"^https?://(?:www\.)?geeksforgeeks\.org/problems/", "", cleaned)
    cleaned = cleaned.split("?", 1)[0].split("#", 1)[0]
    cleaned = cleaned.strip("/")
    cleaned = re.sub(r"/\d+$", "", cleaned)
    return cleaned


def normalize_gfg_title(title: str) -> str:
    cleaned = re.sub(r"[^a-z0-9\s]", " ", title.lower().strip())
    return re.sub(r"\s+", " ", cleaned).strip()


def fetch_gfg_profile(
    handle: str = DEFAULT_GFG_HANDLE,
    year: Optional[int] = None,
    timeout: int = 15,
    max_retries: int = 3,
    backoff_base: float = 1.0,
    sleep_fn: Callable[[float], None] = time.sleep,
    opener: Callable[..., Any] = urllib.request.urlopen,
) -> Dict[str, Any]:
    """Fetch public profile summary, solved problems, and yearly submission heatmap from GeeksforGeeks."""
    target_year = year or datetime.now(timezone.utc).year
    now_iso = datetime.now(timezone.utc).isoformat(timespec="seconds")

    info_resp = request_json_with_retry(
        GFG_PROFILE_INFO_URL.format(handle=urllib.parse.quote(handle, safe="")),
        method="GET",
        timeout=timeout,
        max_retries=max_retries,
        backoff_base=backoff_base,
        sleep_fn=sleep_fn,
        opener=opener,
    )
    info = info_resp.get("data")
    if not isinstance(info, dict) or not info:
        raise FetchError(f"GeeksforGeeks profile '{handle}' not found or returned empty data")

    subs_resp = request_json_with_retry(
        GFG_SUBMISSIONS_URL,
        method="POST",
        payload={"handle": handle, "requestType": "", "year": "", "month": ""},
        timeout=timeout,
        max_retries=max_retries,
        backoff_base=backoff_base,
        sleep_fn=sleep_fn,
        opener=opener,
    )
    subs_by_diff = subs_resp.get("result") or {}

    year_resp = request_json_with_retry(
        GFG_SUBMISSIONS_URL,
        method="POST",
        payload={"handle": handle, "requestType": "getYearwiseUserSubmissions", "year": target_year, "month": ""},
        timeout=timeout,
        max_retries=max_retries,
        backoff_base=backoff_base,
        sleep_fn=sleep_fn,
        opener=opener,
    )
    raw_daily = year_resp.get("result") or {}
    daily_submissions = (
        {str(k): int(v) for k, v in raw_daily.items() if isinstance(v, (int, float))}
        if isinstance(raw_daily, dict)
        else {}
    )

    difficulty_counts: Dict[str, int] = {d: 0 for d in DIFFICULTY_ORDER}
    solved_problems: List[Dict[str, Any]] = []
    seen_ids = set()

    if isinstance(subs_by_diff, dict):
        for diff in DIFFICULTY_ORDER:
            bucket = subs_by_diff.get(diff)
            if not isinstance(bucket, dict):
                continue
            valid_items = 0
            for prob_id, item in bucket.items():
                if not isinstance(item, dict):
                    continue
                pid_str = str(prob_id).strip()
                if not pid_str or pid_str in seen_ids:
                    continue
                seen_ids.add(pid_str)
                valid_items += 1
                slug = normalize_gfg_slug(str(item.get("slug", "")))
                submitted_at = str(item.get("user_subtime", "")).strip() or None
                date_part = submitted_at[:10] if submitted_at and len(submitted_at) >= 10 else None
                title = str(item.get("pname") or slug).strip()
                solved_problems.append(
                    {
                        "gfg_id": pid_str,
                        "slug": slug,
                        "normalized_title": normalize_gfg_title(title),
                        "title": title,
                        "raw_difficulty": diff,
                        "difficulty": map_gfg_to_unified_difficulty(diff),
                        "language": normalize_gfg_language(item.get("lang")),
                        "submitted_at": submitted_at,
                        "date": date_part,
                        "question_url": f"https://www.geeksforgeeks.org/problems/{slug}/1" if slug else None,
                        "in_repository": False,
                        "repo_solution_path": None,
                    }
                )
            difficulty_counts[diff] = valid_items

    solved_problems.sort(key=lambda p: p.get("submitted_at") or "", reverse=True)

    score_raw = info.get("score")
    monthly_raw = info.get("monthly_score")
    total_raw = info.get("total_problems_solved")
    rank_raw = info.get("institute_rank")

    return {
        "handle": handle,
        "name": info.get("name") or handle,
        "profile_url": f"https://www.geeksforgeeks.org/profile/{handle}?tab=activity",
        "profile_image_url": info.get("profile_image_url"),
        "created_date": info.get("created_date"),
        "coding_score": int(score_raw) if isinstance(score_raw, (int, float)) else None,
        "monthly_score": int(monthly_raw) if isinstance(monthly_raw, (int, float)) else None,
        "total_problems_solved": int(total_raw) if isinstance(total_raw, (int, float)) else len(solved_problems),
        "institute_name": info.get("institute_name"),
        "institute_rank": str(rank_raw).strip() if rank_raw not in (None, "") else None,
        "articles_published": int(info["total_articles_published"])
        if isinstance(info.get("total_articles_published"), (int, float))
        else None,
        "potd_current_streak": int(info["pod_solved_current_streak"])
        if isinstance(info.get("pod_solved_current_streak"), (int, float))
        else None,
        "potd_longest_streak": int(info["pod_solved_longest_streak"])
        if isinstance(info.get("pod_solved_longest_streak"), (int, float))
        else None,
        "potd_solved": int(info["pod_correct_submissions_count"])
        if isinstance(info.get("pod_correct_submissions_count"), (int, float))
        else None,
        "difficulty_counts": difficulty_counts,
        "heatmap_year": target_year,
        "year_submissions_count": sum(daily_submissions.values()),
        "daily_submissions": daily_submissions,
        "solved_problems": solved_problems,
        "fetched_at": now_iso,
        "source_status": "live",
        "sync_metadata": {
            "source": "GeeksforGeeks",
            "last_attempted_at": now_iso,
            "last_successful_at": now_iso,
            "status": "live",
            "last_error": None,
            "cache_status": "fresh",
            "is_stale": False,
        },
    }


def load_or_fetch_gfg_profile(
    cache_path: Path,
    handle: str = DEFAULT_GFG_HANDLE,
    fetch_live: bool = True,
    year: Optional[int] = None,
    sleep_fn: Callable[[float], None] = time.sleep,
    opener: Callable[..., Any] = urllib.request.urlopen,
) -> Optional[Dict[str, Any]]:
    """Fetch live GFG profile data and persist cache; fall back cleanly to cache if offline/error."""
    existing_cached: Optional[Dict[str, Any]] = None
    if cache_path.is_file():
        try:
            existing_cached = json.loads(cache_path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            existing_cached = None

    attempt_iso = datetime.now(timezone.utc).isoformat(timespec="seconds")
    if fetch_live:
        try:
            profile = fetch_gfg_profile(
                handle=handle,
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
                    "source": "GeeksforGeeks",
                    "last_attempted_at": attempt_iso,
                    "last_successful_at": last_ok,
                    "status": "cached",
                    "last_error": str(exc),
                    "cache_status": "fallback",
                    "is_stale": True,
                }
                return existing_cached
            return {
                "handle": handle,
                "name": handle,
                "profile_url": f"https://www.geeksforgeeks.org/profile/{handle}?tab=activity",
                "profile_image_url": None,
                "created_date": None,
                "coding_score": None,
                "monthly_score": None,
                "total_problems_solved": None,
                "institute_name": None,
                "institute_rank": None,
                "articles_published": None,
                "potd_current_streak": None,
                "potd_longest_streak": None,
                "potd_solved": None,
                "difficulty_counts": {d: None for d in DIFFICULTY_ORDER},
                "heatmap_year": year or datetime.now(timezone.utc).year,
                "year_submissions_count": None,
                "daily_submissions": {},
                "solved_problems": [],
                "fetched_at": None,
                "source_status": "unavailable",
                "sync_metadata": {
                    "source": "GeeksforGeeks",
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
            "source": "GeeksforGeeks",
            "last_attempted_at": last_ok or attempt_iso,
            "last_successful_at": last_ok,
            "status": "cached",
            "last_error": None,
            "cache_status": "fresh" if last_ok else "none",
            "is_stale": False,
        }
        return existing_cached

    return None
