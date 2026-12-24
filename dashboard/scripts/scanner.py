"""Main DSA repository scanner, deduplicator, statistics engine, and JSON generator."""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import sys
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from gfg_profile import DEFAULT_GFG_HANDLE, load_or_fetch_gfg_profile, normalize_gfg_slug  # noqa: E402
from git_history import load_git_history  # noqa: E402
from leetcode_profile import DEFAULT_LEETCODE_USERNAME, load_or_fetch_leetcode_profile  # noqa: E402
from parsers import (  # noqa: E402
    is_gfg_markdown_file,
    is_leetcode_folder,
    normalize_concept_key,
    parse_gfg_markdown,
    parse_leetcode_folder,
)
from svg_generator import generate_summary_svg  # noqa: E402
from validator import validate_dataset  # noqa: E402


REPO_OWNER = "Irfanshaikh016"
REPO_NAME = "leetcode"
REPO_URL = f"https://github.com/{REPO_OWNER}/{REPO_NAME}"
PROFILE_URL = f"https://github.com/{REPO_OWNER}"


def merge_duplicate_records(records: List[Dict[str, Any]]) -> Tuple[List[Dict[str, Any]], int]:
    """Deduplicate records sharing (platform, problem_id) while preserving multiple submissions."""
    grouped: Dict[Tuple[str, str], List[Dict[str, Any]]] = defaultdict(list)
    for rec in records:
        key = (rec["platform"], str(rec["problem_id"]).lower())
        grouped[key].append(rec)

    deduped: List[Dict[str, Any]] = []
    duplicate_records_merged = 0

    for _, group in grouped.items():
        if len(group) == 1:
            deduped.append(group[0])
            continue

        duplicate_records_merged += len(group) - 1
        primary = dict(group[0])
        merged_subs = list(primary.get("submissions", []))
        merged_files = list(primary.get("solution_files", []))
        merged_langs = list(primary.get("languages", []))
        merged_warnings = list(primary.get("metadata_warnings", []))

        for extra in group[1:]:
            for s in extra.get("submissions", []):
                merged_subs.append(s)
            for f in extra.get("solution_files", []):
                if f not in merged_files:
                    merged_files.append(f)
            for lang in extra.get("languages", []):
                if lang not in merged_langs:
                    merged_langs.append(lang)
            for w in extra.get("metadata_warnings", []):
                if w not in merged_warnings:
                    merged_warnings.append(w)
            if primary.get("difficulty") == "Unknown" and extra.get("difficulty") != "Unknown":
                primary["difficulty"] = extra["difficulty"]
            if not primary.get("question_url") and extra.get("question_url"):
                primary["question_url"] = extra["question_url"]

        primary["submissions"] = merged_subs
        primary["solution_files"] = merged_files
        primary["languages"] = merged_langs
        primary["metadata_warnings"] = merged_warnings
        primary["total_submissions"] = len(merged_subs)
        primary["accepted_solutions_count"] = sum(
            1 for s in merged_subs if str(s.get("status", "")).lower() in {"correct", "accepted", "passed"}
        )
        deduped.append(primary)

    return deduped, duplicate_records_merged


def annotate_unique_concepts(records: List[Dict[str, Any]]) -> Tuple[int, List[Dict[str, Any]]]:
    """Identify verified cross-platform matching concepts without merging platform records."""
    by_concept: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    for rec in records:
        if rec["status"] == "Incomplete":
            continue
        key = rec.get("concept_key") or rec["id"]
        by_concept[key].append(rec)

    cross_platform_concepts: List[Dict[str, Any]] = []
    for key, group in by_concept.items():
        platforms = sorted({r["platform"] for r in group})
        if len(platforms) > 1:
            cross_platform_concepts.append(
                {
                    "concept_key": key,
                    "title": group[0]["title"],
                    "platforms": platforms,
                    "record_ids": [r["id"] for r in group],
                }
            )
        for r in group:
            r["shared_platforms"] = platforms
            r["is_cross_platform_duplicate"] = len(platforms) > 1

    for rec in records:
        rec.setdefault("shared_platforms", [rec["platform"]])
        rec.setdefault("is_cross_platform_duplicate", False)

    return len(by_concept), cross_platform_concepts


def compute_streaks(active_dates: List[str], reference_date: date) -> Tuple[int, int]:
    """Compute (current_streak, longest_streak) from sorted unique YYYY-MM-DD dates."""
    if not active_dates:
        return 0, 0

    parsed = sorted({date.fromisoformat(d) for d in active_dates})
    date_set = set(parsed)

    # Longest streak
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

    # Current streak: active today or yesterday continuing backwards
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


def build_heatmap(records: List[Dict[str, Any]], reference_date: date) -> Dict[str, Any]:
    """Build 52-week contribution heatmap separating verified submissions, git commits, and unknown dates."""
    start_date = reference_date - timedelta(days=364)
    # Align grid start to Sunday (like GitHub) while keeping 52+ weeks
    days_since_sunday = (start_date.weekday() + 1) % 7
    grid_start = start_date - timedelta(days=days_since_sunday)

    verified_daily: Dict[str, Dict[str, Any]] = defaultdict(lambda: {"count": 0, "problems": []})
    commit_daily: Dict[str, Dict[str, Any]] = defaultdict(lambda: {"count": 0, "problems": []})
    combined_daily: Dict[str, Dict[str, Any]] = defaultdict(
        lambda: {"count": 0, "verified_count": 0, "commit_count": 0, "problems": []}
    )
    unknown_date_records: List[str] = []

    for rec in records:
        if rec["activity_date_source"] == "unknown" or not rec.get("submission_date"):
            unknown_date_records.append(rec["id"])
            continue

        subs = rec.get("submissions") or []
        if subs:
            for sub in subs:
                d = sub.get("date")
                if not d:
                    continue
                src = sub.get("source")
                label = f"{rec['title']} ({rec['platform']})"
                if src == "verified_submission":
                    verified_daily[d]["count"] += 1
                    if label not in verified_daily[d]["problems"]:
                        verified_daily[d]["problems"].append(label)
                    combined_daily[d]["verified_count"] += 1
                else:
                    commit_daily[d]["count"] += 1
                    if label not in commit_daily[d]["problems"]:
                        commit_daily[d]["problems"].append(label)
                    combined_daily[d]["commit_count"] += 1
                combined_daily[d]["count"] += 1
                if label not in combined_daily[d]["problems"]:
                    combined_daily[d]["problems"].append(label)
        else:
            d = rec["submission_date"]
            label = f"{rec['title']} ({rec['platform']})"
            if rec["activity_date_source"] == "verified_submission":
                verified_daily[d]["count"] += 1
                verified_daily[d]["problems"].append(label)
                combined_daily[d]["verified_count"] += 1
            else:
                commit_daily[d]["count"] += 1
                commit_daily[d]["problems"].append(label)
                combined_daily[d]["commit_count"] += 1
            combined_daily[d]["count"] += 1
            combined_daily[d]["problems"].append(label)

    days_list: List[Dict[str, Any]] = []
    cursor = grid_start
    while cursor <= reference_date:
        d_str = cursor.isoformat()
        comb = combined_daily.get(d_str, {"count": 0, "verified_count": 0, "commit_count": 0, "problems": []})
        ver = verified_daily.get(d_str, {"count": 0, "problems": []})
        com = commit_daily.get(d_str, {"count": 0, "problems": []})
        days_list.append(
            {
                "date": d_str,
                "weekday": (cursor.weekday() + 1) % 7,  # 0=Sun .. 6=Sat
                "combined_count": comb["count"],
                "verified_count": ver["count"],
                "commit_count": com["count"],
                "problems": comb["problems"],
                "verified_problems": ver["problems"],
                "commit_problems": com["problems"],
            }
        )
        cursor += timedelta(days=1)

    combined_dates = sorted(combined_daily.keys())
    verified_dates = sorted(verified_daily.keys())
    commit_dates = sorted(commit_daily.keys())

    comb_curr, comb_long = compute_streaks(combined_dates, reference_date)
    ver_curr, ver_long = compute_streaks(verified_dates, reference_date)
    com_curr, com_long = compute_streaks(commit_dates, reference_date)

    return {
        "start_date": grid_start.isoformat(),
        "end_date": reference_date.isoformat(),
        "total_days_in_grid": len(days_list),
        "days": days_list,
        "unknown_date_count": len(unknown_date_records),
        "unknown_date_ids": unknown_date_records,
        "metrics": {
            "combined": {
                "active_days": len(combined_dates),
                "total_events": sum(v["count"] for v in combined_daily.values()),
                "current_streak": comb_curr,
                "longest_streak": comb_long,
            },
            "verified_submissions": {
                "active_days": len(verified_dates),
                "total_events": sum(v["count"] for v in verified_daily.values()),
                "current_streak": ver_curr,
                "longest_streak": ver_long,
            },
            "git_commits": {
                "active_days": len(commit_dates),
                "total_events": sum(v["count"] for v in commit_daily.values()),
                "current_streak": com_curr,
                "longest_streak": com_long,
            },
        },
    }


def build_analytics(records: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Compute platform-specific and combined analytics distributions."""
    lc_records = [r for r in records if r["platform"] == "LeetCode" and r["status"] != "Incomplete"]
    gfg_records = [r for r in records if r["platform"] == "GeeksforGeeks" and r["status"] != "Incomplete"]

    def count_languages(recs: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        counter: Counter[str] = Counter()
        for r in recs:
            langs = r.get("languages") or ([r["language"]] if r.get("language") else ["Unknown"])
            for lang in langs:
                counter[lang] += 1
        return [{"name": k, "count": v} for k, v in counter.most_common()]

    def count_topics(recs: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        counter: Counter[str] = Counter()
        for r in recs:
            topics = r.get("topics") or ["Unclassified"]
            for t in topics:
                counter[t] += 1
        return [{"name": k, "count": v} for k, v in counter.most_common()]

    # Monthly & weekly trends
    monthly_map: Dict[str, Dict[str, int]] = defaultdict(lambda: {"LeetCode": 0, "GeeksforGeeks": 0, "total": 0})
    weekly_map: Dict[str, Dict[str, int]] = defaultdict(lambda: {"LeetCode": 0, "GeeksforGeeks": 0, "total": 0})

    for r in records:
        if r["status"] == "Incomplete" or not r.get("submission_date"):
            continue
        d = date.fromisoformat(r["submission_date"])
        month_key = d.strftime("%Y-%m")
        iso_year, iso_week, _ = d.isocalendar()
        week_key = f"{iso_year}-W{iso_week:02d}"
        monthly_map[month_key][r["platform"]] += 1
        monthly_map[month_key]["total"] += 1
        weekly_map[week_key][r["platform"]] += 1
        weekly_map[week_key]["total"] += 1

    monthly_trends = [{"period": k, **monthly_map[k]} for k in sorted(monthly_map.keys())]
    weekly_trends = [{"period": k, **weekly_map[k]} for k in sorted(weekly_map.keys())]

    # GFG specific metrics
    gfg_marks = sum(r["marks"] for r in gfg_records if isinstance(r.get("marks"), (int, float)))
    gfg_accepted_solutions = sum(r.get("accepted_solutions_count", 0) for r in gfg_records)
    gfg_multi_solution = [
        {"title": r["title"], "accepted_solutions": r["accepted_solutions_count"], "marks": r["marks"]}
        for r in gfg_records
        if r.get("accepted_solutions_count", 0) > 1
    ]
    tc_counter = Counter(r.get("time_complexity") or "Unknown" for r in gfg_records)
    sc_counter = Counter(r.get("space_complexity") or "Unknown" for r in gfg_records)

    # Difficulty comparison by platform
    diff_comparison = []
    for diff in ("Easy", "Medium", "Hard", "Unknown"):
        lc_c = sum(1 for r in lc_records if r["difficulty"] == diff)
        gfg_c = sum(1 for r in gfg_records if r["difficulty"] == diff)
        diff_comparison.append(
            {
                "difficulty": diff,
                "LeetCode": lc_c,
                "GeeksforGeeks": gfg_c,
                "total": lc_c + gfg_c,
            }
        )

    # Topic-wise progress across platforms
    topic_map: Dict[str, Dict[str, int]] = defaultdict(lambda: {"LeetCode": 0, "GeeksforGeeks": 0, "total": 0})
    for r in records:
        if r["status"] == "Incomplete":
            continue
        topics = r.get("topics") or ["Unclassified"]
        for t in topics:
            topic_map[t][r["platform"]] += 1
            topic_map[t]["total"] += 1
    topic_progress = [
        {"topic": k, **topic_map[k]}
        for k in sorted(topic_map.keys(), key=lambda x: (-topic_map[x]["total"], x))
    ]

    # Language-wise progress across platforms (counts + percentages)
    lang_map: Dict[str, Dict[str, int]] = defaultdict(lambda: {"LeetCode": 0, "GeeksforGeeks": 0, "total": 0})
    for r in records:
        if r["status"] == "Incomplete":
            continue
        langs = r.get("languages") or [r.get("language") or "Unknown"]
        for l_name in langs:
            lang_map[l_name][r["platform"]] += 1
            lang_map[l_name]["total"] += 1
    total_lang_entries = sum(v["total"] for v in lang_map.values())
    language_progress = [
        {
            "language": k,
            **lang_map[k],
            "percentage": round((lang_map[k]["total"] / total_lang_entries) * 100, 1)
            if total_lang_entries > 0
            else 0.0,
        }
        for k in sorted(lang_map.keys(), key=lambda x: (-lang_map[x]["total"], x))
    ]

    recent_lc = sorted(
        lc_records,
        key=lambda r: r.get("submitted_at") or "",
        reverse=True,
    )[:6]

    recent_gfg = sorted(
        gfg_records,
        key=lambda r: r.get("submitted_at") or "",
        reverse=True,
    )[:6]

    return {
        "leetcode": {
            "total_solved": len(lc_records),
            "difficulty": {
                "Easy": sum(1 for r in lc_records if r["difficulty"] == "Easy"),
                "Medium": sum(1 for r in lc_records if r["difficulty"] == "Medium"),
                "Hard": sum(1 for r in lc_records if r["difficulty"] == "Hard"),
                "Unknown": sum(1 for r in lc_records if r["difficulty"] == "Unknown"),
            },
            "languages": count_languages(lc_records),
            "topics": count_topics(lc_records),
            "recent_problems": [
                {
                    "id": r["id"],
                    "problem_id": r["problem_id"],
                    "title": r["title"],
                    "difficulty": r["difficulty"],
                    "language": r["language"],
                    "submission_date": r["submission_date"],
                    "activity_date_source": r["activity_date_source"],
                    "runtime": r.get("runtime"),
                    "memory": r.get("memory"),
                }
                for r in recent_lc
            ],
            "total_commits_tracked": sum(r.get("total_submissions", 0) for r in lc_records),
        },
        "geeksforgeeks": {
            "total_solved": len(gfg_records),
            "accepted_solutions": gfg_accepted_solutions,
            "marks_earned": int(gfg_marks) if float(gfg_marks).is_integer() else gfg_marks,
            "multiple_accepted_problems": gfg_multi_solution,
            "languages": count_languages(gfg_records),
            "time_complexities": [{"name": k, "count": v} for k, v in tc_counter.most_common()],
            "space_complexities": [{"name": k, "count": v} for k, v in sc_counter.most_common()],
            "submission_dates": sorted({r["submission_date"] for r in gfg_records if r.get("submission_date")}, reverse=True),
            "recent_problems": [
                {
                    "id": r["id"],
                    "title": r["title"],
                    "display_subtitle": r.get("display_subtitle"),
                    "marks": r["marks"],
                    "accepted_solutions_count": r["accepted_solutions_count"],
                    "submission_date": r["submission_date"],
                    "time_complexity": r["time_complexity"],
                    "space_complexity": r["space_complexity"],
                }
                for r in recent_gfg
            ],
        },
        "combined": {
            "platform_comparison": [
                {"platform": "LeetCode", "solved": len(lc_records)},
                {"platform": "GeeksforGeeks", "solved": len(gfg_records)},
            ],
            "monthly_trends": monthly_trends,
            "weekly_trends": weekly_trends,
            "difficulty_comparison": diff_comparison,
            "topic_progress": topic_progress,
            "language_progress": language_progress,
        },
    }


def enrich_with_gfg_profile(
    records: List[Dict[str, Any]],
    gfg_profile: Optional[Dict[str, Any]],
) -> Optional[Dict[str, Any]]:
    """Cross-reference repo GFG records with live GFG profile data and mark repo sync status."""
    if not gfg_profile:
        return None

    profile_copy = json.loads(json.dumps(gfg_profile))
    repo_by_slug: Dict[str, Dict[str, Any]] = {}
    repo_by_title: Dict[str, Dict[str, Any]] = {}
    for rec in records:
        if rec["platform"] != "GeeksforGeeks":
            continue
        if rec.get("slug"):
            repo_by_slug[normalize_gfg_slug(str(rec["slug"]))] = rec
        norm_title = normalize_concept_key(str(rec.get("title", "")))
        if norm_title and norm_title not in {"easy", "medium", "hard", "basic", "school"}:
            repo_by_title[norm_title] = rec

    for p_entry in profile_copy.get("solved_problems", []):
        slug = normalize_gfg_slug(str(p_entry.get("slug", "")))
        norm_title = normalize_concept_key(str(p_entry.get("title", "")))
        repo_rec = repo_by_slug.get(slug) if slug else None
        if not repo_rec and norm_title:
            candidate = repo_by_title.get(norm_title)
            # Only allow title fallback when candidate has no conflicting slug
            if candidate and (not candidate.get("slug") or not slug or normalize_gfg_slug(candidate["slug"]) == slug):
                repo_rec = candidate

        if repo_rec:
            p_entry["in_repository"] = True
            p_entry["repo_solution_path"] = repo_rec["solution_path"]

            if repo_rec.get("difficulty") == "Unknown" and p_entry.get("difficulty") != "Unknown":
                repo_rec["difficulty"] = p_entry["difficulty"]
                repo_rec["raw_difficulty"] = p_entry.get("raw_difficulty")
                repo_rec["difficulty_source"] = "gfg_profile"
                repo_rec["metadata_warnings"] = [
                    w for w in repo_rec.get("metadata_warnings", []) if w != "Missing difficulty metadata"
                ]

            official_title = p_entry.get("title")
            if official_title and repo_rec.get("title", "").lower() in {"easy", "medium", "hard", "basic", "school"}:
                repo_rec["display_subtitle"] = official_title
                repo_rec["concept_key"] = normalize_concept_key(official_title)
        else:
            p_entry["in_repository"] = False
            p_entry["repo_solution_path"] = None

    return profile_copy


def enrich_with_leetcode_profile(
    records: List[Dict[str, Any]],
    leetcode_profile: Optional[Dict[str, Any]],
) -> Optional[Dict[str, Any]]:
    """Cross-reference repo LeetCode folders with live LeetCode recent AC submissions."""
    if not leetcode_profile:
        return None

    profile_copy = json.loads(json.dumps(leetcode_profile))
    repo_by_slug: Dict[str, Dict[str, Any]] = {}
    for rec in records:
        if rec["platform"] == "LeetCode" and rec.get("slug"):
            repo_by_slug[str(rec["slug"]).strip().lower()] = rec

    for sub in profile_copy.get("recent_accepted_submissions", []):
        slug = str(sub.get("slug", "")).strip().lower()
        repo_rec = repo_by_slug.get(slug)
        sub["in_repository"] = bool(repo_rec)
        sub["repo_solution_path"] = repo_rec["solution_path"] if repo_rec else None

    return profile_copy


def _default_sync_status(source: str, now_iso: str) -> Dict[str, Any]:
    return {
        "source": source,
        "last_attempted_at": now_iso,
        "last_successful_at": None,
        "status": "unavailable",
        "last_error": None,
        "cache_status": "none",
        "is_stale": True,
    }


def scan_repository(
    repo_root: Path,
    reference_date: Optional[date] = None,
    gfg_profile: Optional[Dict[str, Any]] = None,
    leetcode_profile: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Scan repository root for LeetCode folders and GFG root Markdown files and build unified dataset."""
    if reference_date is None:
        reference_date = datetime.now(timezone.utc).date()

    now_iso = datetime.now(timezone.utc).isoformat(timespec="seconds")
    file_commits = load_git_history(repo_root)
    raw_records: List[Dict[str, Any]] = []

    for entry in sorted(repo_root.iterdir(), key=lambda p: p.name.lower()):
        if is_leetcode_folder(entry):
            raw_records.append(parse_leetcode_folder(entry, file_commits))
        elif is_gfg_markdown_file(entry):
            raw_records.append(parse_gfg_markdown(entry, file_commits))

    records, duplicates_merged = merge_duplicate_records(raw_records)
    enriched_gfg_profile = enrich_with_gfg_profile(records, gfg_profile)
    enriched_lc_profile = enrich_with_leetcode_profile(records, leetcode_profile)
    unique_concepts_count, cross_platform_matches = annotate_unique_concepts(records)

    # Sort newest activity first, then title
    records.sort(
        key=lambda r: (r.get("submitted_at") or "", r["platform"], r["title"].lower()),
        reverse=True,
    )

    solved_records = [r for r in records if r["status"] != "Incomplete"]
    lc_solved = sum(1 for r in solved_records if r["platform"] == "LeetCode")
    gfg_solved = sum(1 for r in solved_records if r["platform"] == "GeeksforGeeks")
    total_platform_solved = lc_solved + gfg_solved
    total_submissions_tracked = sum(r.get("total_submissions", 0) for r in records)

    heatmap = build_heatmap(records, reference_date)
    combined_metrics = heatmap["metrics"]["combined"]

    # Difficulty distribution across tracked problems (no invented platform totals!)
    difficulty_distribution: List[Dict[str, Any]] = []
    for diff in ("Easy", "Medium", "Hard", "Unknown"):
        solved_c = sum(1 for r in solved_records if r["difficulty"] == diff)
        pct = round((solved_c / total_platform_solved) * 100, 1) if total_platform_solved > 0 else 0.0
        difficulty_distribution.append(
            {
                "difficulty": diff,
                "solved": solved_c,
                "platform_total": None,  # Platform totals unavailable offline; never invented
                "share_percentage": pct,
                "leetcode_solved": sum(1 for r in solved_records if r["platform"] == "LeetCode" and r["difficulty"] == diff),
                "gfg_solved": sum(1 for r in solved_records if r["platform"] == "GeeksforGeeks" and r["difficulty"] == diff),
            }
        )

    analytics = build_analytics(records)

    github_sync = {
        "source": "GitHub",
        "last_attempted_at": now_iso,
        "last_successful_at": now_iso,
        "status": "live",
        "last_error": None,
        "cache_status": "fresh",
        "is_stale": False,
    }
    lc_sync = (
        enriched_lc_profile.get("sync_metadata")
        if isinstance(enriched_lc_profile, dict) and isinstance(enriched_lc_profile.get("sync_metadata"), dict)
        else _default_sync_status("LeetCode", now_iso)
    )
    gfg_sync = (
        enriched_gfg_profile.get("sync_metadata")
        if isinstance(enriched_gfg_profile, dict) and isinstance(enriched_gfg_profile.get("sync_metadata"), dict)
        else _default_sync_status("GeeksforGeeks", now_iso)
    )

    dataset: Dict[str, Any] = {
        "metadata": {
            "generated_at": now_iso,
            "github_username": REPO_OWNER,
            "display_name": "Irfan_Shaikh016",
            "github_profile_url": PROFILE_URL,
            "repository_url": REPO_URL,
            "repository_name": REPO_NAME,
            "default_branch": "main",
            "schema_version": "2.0.0",
            "duplicates_merged": duplicates_merged,
            "incomplete_records_count": sum(1 for r in records if r["status"] == "Incomplete"),
        },
        "synchronization": {
            "github_repository": github_sync,
            "leetcode_profile": lc_sync,
            "gfg_profile": gfg_sync,
        },
        "summary": {
            "total_platform_solved": total_platform_solved,
            "total_unique_concepts": unique_concepts_count,
            "leetcode_solved": lc_solved,
            "gfg_solved": gfg_solved,
            "current_streak": combined_metrics["current_streak"],
            "longest_streak": combined_metrics["longest_streak"],
            "total_active_days": combined_metrics["active_days"],
            "total_submissions_tracked": total_submissions_tracked,
            "gfg_marks_earned": analytics["geeksforgeeks"]["marks_earned"],
            "gfg_profile_solved": enriched_gfg_profile["total_problems_solved"] if enriched_gfg_profile else None,
            "gfg_coding_score": enriched_gfg_profile["coding_score"] if enriched_gfg_profile else None,
            "leetcode_profile_solved": enriched_lc_profile["total_solved"] if enriched_lc_profile else None,
            "leetcode_contest_rating": enriched_lc_profile["contest_rating"] if enriched_lc_profile else None,
            "cross_platform_matches": cross_platform_concepts_summary(cross_platform_matches),
        },
        "difficulty_distribution": difficulty_distribution,
        "heatmap": heatmap,
        "analytics": analytics,
        "leetcode_profile": enriched_lc_profile,
        "gfg_profile": enriched_gfg_profile,
        "problems": records,
    }

    warnings = validate_dataset(dataset)
    dataset["metadata"]["validation_warnings"] = warnings
    return dataset


def cross_platform_concepts_summary(matches: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    return matches


def _preserve_timestamp_if_unchanged(dataset: Dict[str, Any], existing_path: Path) -> None:
    """Keep existing generated_at when no repository data changed, avoiding noisy CI commits."""
    if not existing_path.is_file():
        return
    try:
        existing = json.loads(existing_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return

    old_ts = existing.get("metadata", {}).get("generated_at")
    new_ts = dataset.get("metadata", {}).get("generated_at")
    old_gfg_ts = (existing.get("gfg_profile") or {}).get("fetched_at")
    old_lc_ts = (existing.get("leetcode_profile") or {}).get("fetched_at")
    if not old_ts:
        return

    def _strip_volatile(obj: Dict[str, Any]) -> Dict[str, Any]:
        clone = json.loads(json.dumps(obj))
        clone.get("metadata", {}).pop("generated_at", None)
        for key in ("gfg_profile", "leetcode_profile"):
            prof = clone.get(key)
            if isinstance(prof, dict):
                prof.pop("fetched_at", None)
                prof.pop("source_status", None)
                prof.pop("sync_metadata", None)
        sync = clone.get("synchronization")
        if isinstance(sync, dict):
            for src_key in ("github_repository", "leetcode_profile", "gfg_profile"):
                src_obj = sync.get(src_key)
                if isinstance(src_obj, dict):
                    src_obj.pop("last_attempted_at", None)
                    src_obj.pop("last_successful_at", None)
        return clone

    if _strip_volatile(existing) == _strip_volatile(dataset):
        dataset["metadata"]["generated_at"] = old_ts
        gh_sync = dataset.get("synchronization", {}).get("github_repository")
        if isinstance(gh_sync, dict):
            old_gh = (existing.get("synchronization") or {}).get("github_repository") or {}
            gh_sync["last_attempted_at"] = old_gh.get("last_attempted_at", old_ts)
            gh_sync["last_successful_at"] = old_gh.get("last_successful_at", old_ts)
        if isinstance(dataset.get("gfg_profile"), dict) and old_gfg_ts:
            dataset["gfg_profile"]["fetched_at"] = old_gfg_ts
        if isinstance(dataset.get("leetcode_profile"), dict) and old_lc_ts:
            dataset["leetcode_profile"]["fetched_at"] = old_lc_ts
    else:
        dataset["metadata"]["generated_at"] = new_ts


def main() -> int:
    parser = argparse.ArgumentParser(description="Scan DSA repository and generate unified dashboard JSON.")
    parser.add_argument(
        "--repo-root",
        type=Path,
        default=Path(__file__).resolve().parents[2],
        help="Path to the repository root",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path(__file__).resolve().parents[1] / "data" / "dsa-data.json",
        help="Path to output JSON file",
    )
    parser.add_argument(
        "--public-output",
        type=Path,
        default=Path(__file__).resolve().parents[1] / "frontend" / "public" / "data" / "dsa-data.json",
        help="Optional mirror path inside frontend/public/data for Vite static serving",
    )
    parser.add_argument(
        "--reference-date",
        type=str,
        default=None,
        help="Optional YYYY-MM-DD reference date for deterministic streak/heatmap calculation",
    )
    parser.add_argument(
        "--gfg-handle",
        type=str,
        default=DEFAULT_GFG_HANDLE,
        help="Public GeeksforGeeks profile handle to sync",
    )
    parser.add_argument(
        "--offline-gfg",
        action="store_true",
        help="Skip live GeeksforGeeks network fetch and use cached gfg-profile.json if available",
    )
    parser.add_argument(
        "--no-gfg-profile",
        action="store_true",
        help="Disable GeeksforGeeks profile sync entirely",
    )
    parser.add_argument(
        "--leetcode-username",
        type=str,
        default=DEFAULT_LEETCODE_USERNAME,
        help="Public LeetCode username to sync",
    )
    parser.add_argument(
        "--offline-leetcode",
        action="store_true",
        help="Skip live LeetCode GraphQL fetch and use cached leetcode-profile.json if available",
    )
    parser.add_argument(
        "--no-leetcode-profile",
        action="store_true",
        help="Disable LeetCode profile sync entirely",
    )
    args = parser.parse_args()

    ref_date = date.fromisoformat(args.reference_date) if args.reference_date else None
    gfg_cache_path = args.output.parent / "gfg-profile.json"
    gfg_profile_data = None
    if not args.no_gfg_profile:
        gfg_profile_data = load_or_fetch_gfg_profile(
            cache_path=gfg_cache_path,
            handle=args.gfg_handle,
            fetch_live=not args.offline_gfg,
            year=ref_date.year if ref_date else None,
        )

    lc_cache_path = args.output.parent / "leetcode-profile.json"
    lc_profile_data = None
    if not args.no_leetcode_profile:
        lc_profile_data = load_or_fetch_leetcode_profile(
            cache_path=lc_cache_path,
            username=args.leetcode_username,
            fetch_live=not args.offline_leetcode,
            year=ref_date.year if ref_date else None,
        )

    dataset = scan_repository(
        args.repo_root.resolve(),
        reference_date=ref_date,
        gfg_profile=gfg_profile_data,
        leetcode_profile=lc_profile_data,
    )
    _preserve_timestamp_if_unchanged(dataset, args.output)

    args.output.parent.mkdir(parents=True, exist_ok=True)
    serialized = json.dumps(dataset, indent=2, ensure_ascii=False) + "\n"
    args.output.write_text(serialized, encoding="utf-8")

    if args.public_output:
        args.public_output.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(args.output, args.public_output)

    dataset_hash = hashlib.sha256(serialized.encode("utf-8")).hexdigest()[:16]
    sync_meta = {
        "generated_at": dataset["metadata"]["generated_at"],
        "dataset_hash": dataset_hash,
        "schema_version": dataset["metadata"]["schema_version"],
        "summary": {
            "total_platform_solved": dataset["summary"]["total_platform_solved"],
            "total_unique_concepts": dataset["summary"]["total_unique_concepts"],
            "leetcode_solved": dataset["summary"]["leetcode_solved"],
            "gfg_solved": dataset["summary"]["gfg_solved"],
        },
        "synchronization": dataset["synchronization"],
    }
    sync_meta_serialized = json.dumps(sync_meta, indent=2, ensure_ascii=False) + "\n"
    sync_meta_output = args.output.parent / "sync-meta.json"
    sync_meta_output.write_text(sync_meta_serialized, encoding="utf-8")
    if args.public_output:
        sync_meta_public = args.public_output.parent / "sync-meta.json"
        shutil.copyfile(sync_meta_output, sync_meta_public)

    svg_content = generate_summary_svg(dataset)
    svg_output = args.output.parent / "dsa-summary.svg"
    svg_output.write_text(svg_content, encoding="utf-8")
    if args.public_output:
        svg_public = args.public_output.parent / "dsa-summary.svg"
        shutil.copyfile(svg_output, svg_public)

    print(
        f"Scanned {len(dataset['problems'])} problems "
        f"(LeetCode={dataset['summary']['leetcode_solved']}, "
        f"GFG={dataset['summary']['gfg_solved']}, "
        f"Unique={dataset['summary']['total_unique_concepts']}). "
        f"Wrote {args.output}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
