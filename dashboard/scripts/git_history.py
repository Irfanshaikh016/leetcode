"""Safe Git commit history extraction for problem activity attribution."""

from __future__ import annotations

import re
import subprocess
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional


LEETSYNC_RE = re.compile(
    r"Time:\s*([0-9.]+\s*ms)\s*\(([^)]+)\)\s*\|\s*Memory:\s*([0-9.]+\s*[KMG]?B)\s*\(([^)]+)\)\s*-\s*LeetSync",
    re.IGNORECASE,
)


@dataclass(frozen=True)
class CommitEvent:
    commit_hash: str
    committed_at: str  # ISO-8601 timestamp
    date: str          # YYYY-MM-DD
    subject: str
    files: List[str]
    runtime: Optional[str] = None
    runtime_percentile: Optional[str] = None
    memory: Optional[str] = None
    memory_percentile: Optional[str] = None
    is_leetsync: bool = False


def parse_leetsync_subject(subject: str) -> Dict[str, Optional[str]]:
    """Extract runtime/memory stats from a LeetSync commit message if present."""
    match = LEETSYNC_RE.search(subject)
    if not match:
        return {
            "runtime": None,
            "runtime_percentile": None,
            "memory": None,
            "memory_percentile": None,
            "is_leetsync": False,
        }
    return {
        "runtime": match.group(1).strip(),
        "runtime_percentile": match.group(2).strip(),
        "memory": match.group(3).strip(),
        "memory_percentile": match.group(4).strip(),
        "is_leetsync": True,
    }


def load_git_history(repo_root: Path) -> Dict[str, List[CommitEvent]]:
    """Return mapping of repo-relative POSIX file path -> chronological list of CommitEvents (oldest first)."""
    if not (repo_root / ".git").exists():
        return {}

    try:
        proc = subprocess.run(
            ["git", "log", "--reverse", "--format=__COMMIT__%n%H%x1f%aI%x1f%s", "--name-only"],
            cwd=str(repo_root),
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            check=False,
        )
    except OSError:
        return {}

    if proc.returncode != 0 or not proc.stdout.strip():
        return {}

    file_commits: Dict[str, List[CommitEvent]] = {}
    blocks = proc.stdout.split("__COMMIT__\n")
    for block in blocks:
        lines = [line.strip() for line in block.splitlines() if line.strip()]
        if not lines:
            continue
        header_parts = lines[0].split("\x1f", 2)
        if len(header_parts) < 3:
            continue
        commit_hash, committed_at, subject = header_parts[0], header_parts[1], header_parts[2]
        date_part = committed_at[:10] if len(committed_at) >= 10 else ""
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", date_part):
            continue

        files = [f.replace("\\", "/") for f in lines[1:]]
        meta = parse_leetsync_subject(subject)
        event = CommitEvent(
            commit_hash=commit_hash,
            committed_at=committed_at,
            date=date_part,
            subject=subject,
            files=files,
            runtime=meta["runtime"],  # type: ignore[arg-type]
            runtime_percentile=meta["runtime_percentile"],  # type: ignore[arg-type]
            memory=meta["memory"],  # type: ignore[arg-type]
            memory_percentile=meta["memory_percentile"],  # type: ignore[arg-type]
            is_leetsync=bool(meta["is_leetsync"]),
        )
        for rel_path in files:
            file_commits.setdefault(rel_path, []).append(event)

    return file_commits


def get_folder_solution_commits(
    file_commits: Dict[str, List[CommitEvent]],
    folder_name: str,
    solution_files: List[str],
) -> List[CommitEvent]:
    """Return commits associated with solution files inside a LeetCode folder."""
    seen_hashes = set()
    events: List[CommitEvent] = []

    target_paths = set(solution_files)
    if not target_paths:
        # Only if no solution files exist, fall back to README commits in folder
        prefix = f"{folder_name}/"
        for path, commits in file_commits.items():
            if path.startswith(prefix):
                for c in commits:
                    if c.commit_hash not in seen_hashes:
                        seen_hashes.add(c.commit_hash)
                        events.append(c)
    else:
        for path in target_paths:
            for c in file_commits.get(path, []):
                if c.commit_hash not in seen_hashes:
                    seen_hashes.add(c.commit_hash)
                    events.append(c)

    events.sort(key=lambda c: c.committed_at)
    return events
