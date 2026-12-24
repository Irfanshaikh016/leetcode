"""Tests for GitHub multi-language/deleted detection, unified analytics, and GitHub Actions automation."""

from __future__ import annotations

import json
import sys
from datetime import date
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parents[1] / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from scanner import _preserve_timestamp_if_unchanged, scan_repository  # noqa: E402


def test_deleted_solution_and_multi_language_detection(tmp_path: Path) -> None:
    """Deleting a solution file removes it on next scan; multi-language folder tracks all languages."""
    lc = tmp_path / "1-two-sum"
    lc.mkdir()
    (lc / "README.md").write_text(
        '<h2><a href="https://leetcode.com/problems/two-sum">Two Sum</a></h2>'
        '<img src="https://img.shields.io/badge/Difficulty-Easy-brightgreen" />',
        encoding="utf-8",
    )
    py_file = lc / "two-sum.py"
    cpp_file = lc / "two-sum.cpp"
    py_file.write_text("class Solution:\n    pass\n", encoding="utf-8")
    cpp_file.write_text("class Solution {};\n", encoding="utf-8")

    ds1 = scan_repository(tmp_path, reference_date=date(2026, 12, 24))
    assert ds1["problems"][0]["languages"] == ["C++", "Python"]
    lang_progress = {l["language"]: l for l in ds1["analytics"]["combined"]["language_progress"]}
    assert lang_progress["Python"]["total"] == 1
    assert lang_progress["C++"]["total"] == 1
    assert lang_progress["Python"]["percentage"] == 50.0

    # Delete C++ file and re-scan
    cpp_file.unlink()
    ds2 = scan_repository(tmp_path, reference_date=date(2026, 12, 24))
    assert ds2["problems"][0]["languages"] == ["Python"]


def test_preserve_timestamp_prevents_noisy_no_change_commits(tmp_path: Path) -> None:
    out_file = tmp_path / "dsa-data.json"
    ds1 = scan_repository(tmp_path, reference_date=date(2026, 12, 24))
    ds1["metadata"]["generated_at"] = "2026-12-24T10:00:00+00:00"
    out_file.write_text(json.dumps(ds1), encoding="utf-8")

    ds2 = scan_repository(tmp_path, reference_date=date(2026, 12, 24))
    ds2["metadata"]["generated_at"] = "2026-12-24T12:00:00+00:00"
    _preserve_timestamp_if_unchanged(ds2, out_file)
    assert ds2["metadata"]["generated_at"] == "2026-12-24T10:00:00+00:00"


def test_workflow_configuration_has_triggers_schedule_concurrency_and_loop_guards() -> None:
    repo_root = Path(__file__).resolve().parents[2]
    wf_path = repo_root / ".github" / "workflows" / "update-dashboard.yml"
    assert wf_path.is_file()
    wf = wf_path.read_text(encoding="utf-8")

    # Push trigger, 5-minute schedule, manual dispatch
    assert "branches:" in wf and "- main" in wf
    assert 'cron: "*/5 * * * *"' in wf
    assert "workflow_dispatch:" in wf

    # Loop prevention & concurrency
    assert "paths-ignore:" in wf
    assert "[skip ci]" in wf
    assert "cancel-in-progress: true" in wf
    assert "cancel-in-progress: false" in wf

    # Least-privilege permissions & validation before deploy
    assert "contents: write" in wf
    assert "pages: write" in wf
    assert "id-token: write" in wf
    assert "pytest dashboard/tests" in wf
    assert "sync-meta.json" in wf
    assert "leetcode-profile.json" in wf
    assert "deploy-pages@v4" in wf
