"""Comprehensive unit and real-world scenario tests for the DSA repository scanner."""

from __future__ import annotations

import json
import subprocess
import sys
from datetime import date
from pathlib import Path

import pytest

SCRIPTS_DIR = Path(__file__).resolve().parents[1] / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from parsers import is_gfg_markdown_file, is_leetcode_folder, parse_gfg_markdown, parse_leetcode_folder  # noqa: E402
from scanner import scan_repository  # noqa: E402


def _init_git_repo(repo_dir: Path) -> None:
    subprocess.run(["git", "init"], cwd=str(repo_dir), check=True, capture_output=True)
    subprocess.run(["git", "config", "user.name", "Test User"], cwd=str(repo_dir), check=True, capture_output=True)
    subprocess.run(["git", "config", "user.email", "test@example.com"], cwd=str(repo_dir), check=True, capture_output=True)


def _git_commit(repo_dir: Path, message: str, iso_date: str) -> None:
    subprocess.run(["git", "add", "."], cwd=str(repo_dir), check=True, capture_output=True)
    env = {
        "GIT_AUTHOR_DATE": iso_date,
        "GIT_COMMITTER_DATE": iso_date,
    }
    import os
    merged_env = {**os.environ, **env}
    subprocess.run(
        ["git", "commit", "-m", message],
        cwd=str(repo_dir),
        env=merged_env,
        check=True,
        capture_output=True,
    )


def test_real_repository_audit_counts() -> None:
    """Verify scanner detects live repository problems and preserves structural invariants."""
    repo_root = Path(__file__).resolve().parents[2]
    dataset = scan_repository(repo_root, reference_date=date(2026, 12, 24))

    summary = dataset["summary"]
    assert summary["leetcode_solved"] >= 9
    assert summary["gfg_solved"] >= 6
    assert summary["total_platform_solved"] == summary["leetcode_solved"] + summary["gfg_solved"]
    assert 1 <= summary["total_unique_concepts"] <= summary["total_platform_solved"]
    assert summary["gfg_marks_earned"] >= 13
    assert any(
        m["title"] == "Container With Most Water"
        for m in summary["cross_platform_matches"]
    )

    # Root README.md must never be treated as a GFG problem
    assert all(p["solution_path"].lower() != "readme.md" for p in dataset["problems"])


def test_platform_classification_and_readme_exclusion(tmp_path: Path) -> None:
    """Root README.md is excluded; LeetCode folders and GFG .md files stay separated."""
    (tmp_path / "README.md").write_text("# My DSA Repo\n", encoding="utf-8")
    (tmp_path / "dashboard").mkdir()
    (tmp_path / "dashboard" / "notes.md").write_text("# Internal\n", encoding="utf-8")

    lc_dir = tmp_path / "1-two-sum"
    lc_dir.mkdir()
    (lc_dir / "README.md").write_text(
        '<h2><a href="https://leetcode.com/problems/two-sum">Two Sum</a></h2> '
        '<img src="https://img.shields.io/badge/Difficulty-Easy-brightgreen" />',
        encoding="utf-8",
    )
    (lc_dir / "two-sum.py").write_text("class Solution:\n    pass\n", encoding="utf-8")

    gfg_file = tmp_path / "Selection Sort.md"
    gfg_file.write_text(
        "## 01. Selection Sort\n\n"
        "[Question Link](https://www.geeksforgeeks.org/problems/selection-sort/1)\n\n"
        "#### Solution 1 (Python)\n"
        "- **Submitted:** 2026-12-15 19:19:53\n"
        "- **Status:** Correct\n"
        "- **Marks:** 2\n\n"
        "```python\nclass Solution:\n    pass\n```\n",
        encoding="utf-8",
    )

    assert not is_gfg_markdown_file(tmp_path / "README.md")
    assert is_gfg_markdown_file(gfg_file)
    assert is_leetcode_folder(lc_dir)
    assert not is_leetcode_folder(tmp_path / "dashboard")

    dataset = scan_repository(tmp_path, reference_date=date(2026, 12, 24))
    assert dataset["summary"]["leetcode_solved"] == 1
    assert dataset["summary"]["gfg_solved"] == 1
    assert dataset["summary"]["total_platform_solved"] == 2


def test_scenario_add_new_leetcode_and_gfg_and_multiple_together(tmp_path: Path) -> None:
    """Scenarios 1, 2, 4: Add new LeetCode folder, new GFG Markdown, and multiple problems together."""
    _init_git_repo(tmp_path)
    (tmp_path / "README.md").write_text("# Repo\n", encoding="utf-8")
    _git_commit(tmp_path, "Initial commit", "2026-12-01T10:00:00+05:30")

    # Add a LeetCode folder (C++) + GFG file together
    lc = tmp_path / "217-contains-duplicate"
    lc.mkdir()
    (lc / "README.md").write_text(
        '<h2><a href="https://leetcode.com/problems/contains-duplicate">Contains Duplicate</a></h2>'
        '<img src="https://img.shields.io/badge/Difficulty-Easy-brightgreen" />',
        encoding="utf-8",
    )
    (lc / "contains-duplicate.cpp").write_text("class Solution { public: bool containsDuplicate() { return true; } };\n", encoding="utf-8")

    (tmp_path / "Binary Search.md").write_text(
        "## 01. Binary Search\n"
        "[Question Link](https://www.geeksforgeeks.org/problems/binary-search-1587115620/1)\n"
        "- **Expected Time Complexity:** O(log n)\n"
        "- **Expected Auxiliary Space Complexity:** O(1)\n\n"
        "#### Solution 1 (C++)\n"
        "- **Submitted:** 2026-12-10 14:20:00\n"
        "- **Status:** Correct\n"
        "- **Marks:** 2\n"
        "```cpp\nint binarysearch(int arr[], int n, int k) { return 0; }\n```\n",
        encoding="utf-8",
    )
    _git_commit(tmp_path, "Time: 12 ms (90.00%) | Memory: 50 MB (80.00%) - LeetSync", "2026-12-10T15:00:00+05:30")

    dataset = scan_repository(tmp_path, reference_date=date(2026, 12, 12))
    assert dataset["summary"]["leetcode_solved"] == 1
    assert dataset["summary"]["gfg_solved"] == 1
    assert dataset["summary"]["total_active_days"] == 1  # Both on 2026-12-10

    lc_rec = next(p for p in dataset["problems"] if p["platform"] == "LeetCode")
    assert lc_rec["problem_id"] == "217"
    assert lc_rec["language"] == "C++"
    assert lc_rec["difficulty"] == "Easy"
    assert lc_rec["activity_date_source"] == "git_commit"
    assert lc_rec["submission_date"] == "2026-12-10"
    assert lc_rec["runtime"] == "12 ms"

    gfg_rec = next(p for p in dataset["problems"] if p["platform"] == "GeeksforGeeks")
    assert gfg_rec["title"] == "Binary Search"
    assert gfg_rec["marks"] == 2
    assert gfg_rec["time_complexity"] == "O(log n)"
    assert gfg_rec["activity_date_source"] == "verified_submission"


def test_scenario_update_existing_solution_and_duplicate_submissions(tmp_path: Path) -> None:
    """Scenarios 3 & 6: Modifying an existing problem updates metadata without duplicating records."""
    gfg_path = tmp_path / "Two Sum GFG.md"
    gfg_path.write_text(
        "## 01. Key Pair\n"
        "[Question Link](https://www.geeksforgeeks.org/problems/key-pair5616/1)\n"
        "#### Solution 1 (Python)\n"
        "- **Submitted:** 2026-12-01 10:00:00\n"
        "- **Status:** Correct\n"
        "- **Marks:** 2\n"
        "```python\npass\n```\n",
        encoding="utf-8",
    )

    first_scan = scan_repository(tmp_path, reference_date=date(2026, 12, 5))
    assert first_scan["summary"]["gfg_solved"] == 1
    assert first_scan["problems"][0]["accepted_solutions_count"] == 1

    # Add second accepted submission to the same file
    gfg_path.write_text(
        "## 01. Key Pair\n"
        "[Question Link](https://www.geeksforgeeks.org/problems/key-pair5616/1)\n"
        "#### Solution 1 (Python)\n"
        "- **Submitted:** 2026-12-02 11:00:00\n"
        "- **Status:** Correct\n"
        "- **Marks:** 0\n"
        "```python\npass\n```\n"
        "#### Solution 2 (Python)\n"
        "- **Submitted:** 2026-12-01 10:00:00\n"
        "- **Status:** Correct\n"
        "- **Marks:** 2\n"
        "```python\npass\n```\n",
        encoding="utf-8",
    )

    second_scan = scan_repository(tmp_path, reference_date=date(2026, 12, 5))
    assert second_scan["summary"]["gfg_solved"] == 1  # Still 1 problem!
    assert second_scan["problems"][0]["accepted_solutions_count"] == 2
    assert second_scan["problems"][0]["marks"] == 2
    assert second_scan["heatmap"]["metrics"]["verified_submissions"]["active_days"] == 2
    assert second_scan["heatmap"]["metrics"]["verified_submissions"]["longest_streak"] == 2


def test_scenario_incomplete_markdown_missing_difficulty_and_no_date(tmp_path: Path) -> None:
    """Scenarios 5, 7, 8: Incomplete markdown, missing difficulty, and no submission date."""
    # Incomplete GFG markdown with no solution block
    (tmp_path / "Draft Problem.md").write_text(
        "## 01. Draft Problem\n"
        "Some incomplete problem notes without code or date.\n",
        encoding="utf-8",
    )

    # LeetCode folder without difficulty badge and without git history
    lc = tmp_path / "999-mystery-problem"
    lc.mkdir()
    (lc / "README.md").write_text("<h2><a href='https://leetcode.com/problems/mystery-problem'>Mystery Problem</a></h2>", encoding="utf-8")
    (lc / "sol.py").write_text("def solve(): return 1\n", encoding="utf-8")

    dataset = scan_repository(tmp_path, reference_date=date(2026, 12, 24))

    # Draft problem is Incomplete, so not counted in solved
    assert dataset["summary"]["gfg_solved"] == 0
    assert dataset["summary"]["leetcode_solved"] == 1
    assert dataset["metadata"]["incomplete_records_count"] == 1

    lc_rec = next(p for p in dataset["problems"] if p["id"] == "leetcode-999")
    assert lc_rec["difficulty"] == "Unknown"
    assert lc_rec["submission_date"] is None
    assert lc_rec["activity_date_source"] == "unknown"
    assert dataset["heatmap"]["unknown_date_count"] == 2


def test_easy_md_generic_heading_does_not_fabricate_difficulty(tmp_path: Path) -> None:
    """Regression test: '## 01. Easy' must not be misclassified as difficulty='Easy'."""
    easy_md = tmp_path / "Easy.md"
    easy_md.write_text(
        "## 01. Easy\n"
        "[Question Link](https://www.geeksforgeeks.org/problems/string-palindromic-ignoring-spaces4723/1)\n"
        "#### Solution 1 (Python)\n"
        "- **Submitted:** 2026-12-05 12:15:13\n"
        "- **Status:** Correct\n"
        "- **Marks:** 2\n"
        "```python\nclass Solution:\n    pass\n```\n",
        encoding="utf-8",
    )
    rec = parse_gfg_markdown(easy_md, {})
    assert rec["title"] == "Easy"
    assert rec["display_subtitle"] == "String Palindromic Ignoring Spaces"
    assert rec["difficulty"] == "Unknown"


def test_json_output_matches_schema() -> None:
    """Verify generated dsa-data.json conforms to schema.json."""
    jsonschema = pytest.importorskip("jsonschema")
    data_path = Path(__file__).resolve().parents[1] / "data" / "dsa-data.json"
    schema_path = Path(__file__).resolve().parents[1] / "data" / "schema.json"

    data = json.loads(data_path.read_text(encoding="utf-8"))
    schema = json.loads(schema_path.read_text(encoding="utf-8"))
    jsonschema.validate(instance=data, schema=schema)


def test_generated_svg_contains_dynamic_metrics() -> None:
    """Verify generated dsa-summary.svg matches live numbers in dsa-data.json."""
    data_path = Path(__file__).resolve().parents[1] / "data" / "dsa-data.json"
    svg_path = Path(__file__).resolve().parents[1] / "data" / "dsa-summary.svg"
    assert data_path.is_file()
    assert svg_path.is_file()

    data = json.loads(data_path.read_text(encoding="utf-8"))
    summary = data["summary"]
    svg = svg_path.read_text(encoding="utf-8")

    assert "<svg" in svg
    assert "Irfan_Shaikh016" in svg
    assert f">{summary['total_platform_solved']}<" in svg
    assert f">{summary['total_unique_concepts']}<" in svg
    assert f">{summary['leetcode_solved']}<" in svg
    assert f">{summary['gfg_solved']}<" in svg


def test_gfg_profile_enriches_repo_difficulty_and_sync_status(tmp_path: Path) -> None:
    """Verify live/cached GFG profile data enriches missing repo difficulties and tracks unsynced problems."""
    (tmp_path / "Easy.md").write_text(
        "## 01. Easy\n"
        "[Question Link](https://www.geeksforgeeks.org/problems/string-palindromic-ignoring-spaces4723/1)\n"
        "#### Solution 1 (Python)\n"
        "- **Submitted:** 2026-12-05 12:15:13\n"
        "- **Status:** Correct\n"
        "- **Marks:** 2\n"
        "```python\nclass Solution:\n    pass\n```\n",
        encoding="utf-8",
    )

    mock_profile = {
        "handle": "irfanshaikh016",
        "name": "Irfan Shaikh",
        "profile_url": "https://www.geeksforgeeks.org/profile/irfanshaikh016?tab=activity",
        "coding_score": 17,
        "monthly_score": 17,
        "total_problems_solved": 2,
        "institute_rank": "0",
        "articles_published": 0,
        "potd_current_streak": 0,
        "potd_longest_streak": 0,
        "potd_solved": 0,
        "difficulty_counts": {"School": 0, "Basic": 0, "Easy": 2, "Medium": 0, "Hard": 0},
        "heatmap_year": 2026,
        "year_submissions_count": 2,
        "daily_submissions": {"2026-12-05": 1, "2026-12-24": 1},
        "solved_problems": [
            {
                "gfg_id": "702983",
                "slug": "string-palindromic-ignoring-spaces4723",
                "title": "Palindrome Sentence",
                "raw_difficulty": "Easy",
                "difficulty": "Easy",
                "language": "Python",
                "submitted_at": "2026-12-05 12:15:13",
                "date": "2026-12-05",
                "question_url": "https://www.geeksforgeeks.org/problems/string-palindromic-ignoring-spaces4723/1",
                "in_repository": False,
                "repo_solution_path": None,
            },
            {
                "gfg_id": "700889",
                "slug": "reverse-an-array",
                "title": "Reverse Array",
                "raw_difficulty": "Easy",
                "difficulty": "Easy",
                "language": "Python",
                "submitted_at": "2026-12-24 20:10:30",
                "date": "2026-12-24",
                "question_url": "https://www.geeksforgeeks.org/problems/reverse-an-array/1",
                "in_repository": False,
                "repo_solution_path": None,
            },
        ],
        "fetched_at": "2026-12-24T14:49:18+00:00",
        "source_status": "live",
    }

    dataset = scan_repository(tmp_path, reference_date=date(2026, 12, 24), gfg_profile=mock_profile)
    assert dataset["summary"]["gfg_solved"] == 1
    assert dataset["summary"]["gfg_profile_solved"] == 2
    assert dataset["summary"]["gfg_coding_score"] == 17

    repo_prob = dataset["problems"][0]
    assert repo_prob["difficulty"] == "Easy"
    assert repo_prob["difficulty_source"] == "gfg_profile"
    assert repo_prob["display_subtitle"] == "Palindrome Sentence"

    gfg_list = dataset["gfg_profile"]["solved_problems"]
    synced = next(p for p in gfg_list if p["slug"] == "string-palindromic-ignoring-spaces4723")
    unsynced = next(p for p in gfg_list if p["slug"] == "reverse-an-array")
    assert synced["in_repository"] is True
    assert synced["repo_solution_path"] == "Easy.md"
    assert unsynced["in_repository"] is False
