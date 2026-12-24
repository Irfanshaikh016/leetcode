"""Fetch and normalize public GeeksforGeeks profile metrics and activity for a handle."""

from __future__ import annotations

import json
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

DEFAULT_GFG_HANDLE = "98irfan6lr2l"
GFG_PROFILE_INFO_URL = "https://authapi.geeksforgeeks.org/api-get/user-profile-info/?handle={handle}"
GFG_SUBMISSIONS_URL = "https://practiceapi.geeksforgeeks.org/api/v1/user/problems/submissions/"

DIFFICULTY_ORDER = ("School", "Basic", "Easy", "Medium", "Hard")


def _http_get_json(url: str, timeout: int = 15) -> Dict[str, Any]:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "DSA-Progress-Dashboard/1.0", "Accept": "application/json"},
        method="GET",
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _http_post_json(url: str, payload: Dict[str, Any], timeout: int = 15) -> Dict[str, Any]:
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        headers={
            "User-Agent": "DSA-Progress-Dashboard/1.0",
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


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


def fetch_gfg_profile(
    handle: str = DEFAULT_GFG_HANDLE,
    year: Optional[int] = None,
    timeout: int = 15,
) -> Dict[str, Any]:
    """Fetch public profile summary, solved problems, and yearly submission heatmap from GeeksforGeeks."""
    target_year = year or datetime.now(timezone.utc).year
    info_resp = _http_get_json(GFG_PROFILE_INFO_URL.format(handle=handle), timeout=timeout)
    info = info_resp.get("data") or {}

    subs_resp = _http_post_json(
        GFG_SUBMISSIONS_URL,
        {"handle": handle, "requestType": "", "year": "", "month": ""},
        timeout=timeout,
    )
    subs_by_diff = subs_resp.get("result") or {}

    year_resp = _http_post_json(
        GFG_SUBMISSIONS_URL,
        {"handle": handle, "requestType": "getYearwiseUserSubmissions", "year": target_year, "month": ""},
        timeout=timeout,
    )
    raw_daily = year_resp.get("result") or {}
    daily_submissions = {str(k): int(v) for k, v in raw_daily.items() if isinstance(v, (int, float))}

    difficulty_counts: Dict[str, int] = {d: 0 for d in DIFFICULTY_ORDER}
    solved_problems: List[Dict[str, Any]] = []

    for diff in DIFFICULTY_ORDER:
        bucket = subs_by_diff.get(diff)
        if not isinstance(bucket, dict):
            continue
        difficulty_counts[diff] = len(bucket)
        for prob_id, item in bucket.items():
            if not isinstance(item, dict):
                continue
            slug = str(item.get("slug", "")).strip()
            submitted_at = str(item.get("user_subtime", "")).strip() or None
            date_part = submitted_at[:10] if submitted_at and len(submitted_at) >= 10 else None
            solved_problems.append(
                {
                    "gfg_id": str(prob_id),
                    "slug": slug,
                    "title": str(item.get("pname", slug)).strip(),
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

    solved_problems.sort(key=lambda p: p.get("submitted_at") or "", reverse=True)

    return {
        "handle": handle,
        "name": info.get("name") or handle,
        "profile_url": f"https://www.geeksforgeeks.org/profile/{handle}?tab=activity",
        "profile_image_url": info.get("profile_image_url"),
        "created_date": info.get("created_date"),
        "coding_score": int(info.get("score") or 0),
        "monthly_score": int(info.get("monthly_score") or 0),
        "total_problems_solved": int(info.get("total_problems_solved") or len(solved_problems)),
        "institute_name": info.get("institute_name"),
        "institute_rank": str(info.get("institute_rank") or "0") or "0",
        "articles_published": int(info.get("total_articles_published") or 0),
        "potd_current_streak": int(info.get("pod_solved_current_streak") or 0),
        "potd_longest_streak": int(info.get("pod_solved_longest_streak") or 0),
        "potd_solved": int(info.get("pod_correct_submissions_count") or 0),
        "difficulty_counts": difficulty_counts,
        "heatmap_year": target_year,
        "year_submissions_count": sum(daily_submissions.values()),
        "daily_submissions": daily_submissions,
        "solved_problems": solved_problems,
        "fetched_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "source_status": "live",
    }


def load_or_fetch_gfg_profile(
    cache_path: Path,
    handle: str = DEFAULT_GFG_HANDLE,
    fetch_live: bool = True,
    year: Optional[int] = None,
) -> Optional[Dict[str, Any]]:
    """Fetch live GFG profile data and persist cache; fall back cleanly to cache if offline."""
    existing_cached: Optional[Dict[str, Any]] = None
    if cache_path.is_file():
        try:
            existing_cached = json.loads(cache_path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            existing_cached = None

    if fetch_live:
        try:
            profile = fetch_gfg_profile(handle=handle, year=year)
            if existing_cached:
                old_cmp = json.loads(json.dumps(existing_cached))
                new_cmp = json.loads(json.dumps(profile))
                old_cmp.pop("fetched_at", None)
                old_cmp.pop("source_status", None)
                new_cmp.pop("fetched_at", None)
                new_cmp.pop("source_status", None)
                if old_cmp == new_cmp and existing_cached.get("fetched_at"):
                    profile["fetched_at"] = existing_cached["fetched_at"]
                    return profile

            cache_path.parent.mkdir(parents=True, exist_ok=True)
            cache_path.write_text(json.dumps(profile, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
            return profile
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, OSError, ValueError):
            pass

    if existing_cached:
        existing_cached["source_status"] = "cached"
        return existing_cached

    return None
