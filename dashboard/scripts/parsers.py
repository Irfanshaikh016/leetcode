"""Parsers for LeetCode problem folders and GeeksforGeeks root Markdown files."""

from __future__ import annotations

import html
import re
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from git_history import CommitEvent, get_folder_solution_commits

LANGUAGE_BY_EXT: Dict[str, str] = {
    ".py": "Python",
    ".cpp": "C++",
    ".cc": "C++",
    ".cxx": "C++",
    ".c": "C",
    ".java": "Java",
    ".js": "JavaScript",
    ".mjs": "JavaScript",
    ".ts": "TypeScript",
    ".go": "Go",
    ".rs": "Rust",
    ".cs": "C#",
    ".rb": "Ruby",
    ".kt": "Kotlin",
    ".kts": "Kotlin",
    ".swift": "Swift",
    ".php": "PHP",
    ".scala": "Scala",
    ".sql": "SQL",
}

LANGUAGE_ALIASES: Dict[str, str] = {
    "py": "Python",
    "python": "Python",
    "python3": "Python",
    "cpp": "C++",
    "c++": "C++",
    "c": "C",
    "java": "Java",
    "js": "JavaScript",
    "javascript": "JavaScript",
    "ts": "TypeScript",
    "typescript": "TypeScript",
    "go": "Go",
    "golang": "Go",
    "rs": "Rust",
    "rust": "Rust",
    "cs": "C#",
    "csharp": "C#",
    "c#": "C#",
    "rb": "Ruby",
    "ruby": "Ruby",
    "kt": "Kotlin",
    "kotlin": "Kotlin",
    "swift": "Swift",
    "php": "PHP",
    "scala": "Scala",
    "sql": "SQL",
}

IGNORED_DIRS = {
    ".git",
    ".github",
    "dashboard",
    "node_modules",
    "__pycache__",
    ".venv",
    "venv",
    "dist",
    "build",
    ".pytest_cache",
}

IGNORED_ROOT_MD = {"readme.md", "contributing.md", "license.md", "changelog.md"}

TOPIC_RULES: List[Tuple[str, List[str]]] = [
    ("Two Pointers", ["two pointer", "two-sum-ii", "valid palindrome", "palindrome", "container with most water", "3sum", "three sum", "triplet", "segregate 0s and 1s", "while i<j", "while i < j"]),
    ("Sliding Window", ["sliding window", "window size", "subarray sum", "longest substring"]),
    ("Binary Search", ["binary search", "bisect", "lower_bound", "upper_bound", "mid = ("]),
    ("Sorting", ["selection sort", "merge sort", "quick sort", "insertion sort", "bubble sort", "sort", "3sum", "triplet"]),
    ("Hashing", ["two sum", "two-sum", "hash", "seen = {}", "dict(", "unordered_map", "hashmap"]),
    ("Strings", ["string", "palindrome", "fizz buzz", "fizz-buzz", "isalnum", "lower()", "substring", "anagram"]),
    ("Arrays", ["array", "nums", "arr[]", "height", "accounts", "concatenation", "segregate", "water", "sum", "sort"]),
    ("Linked Lists", ["linked list", "listnode", ".next"]),
    ("Stacks", ["stack", "monotonic stack", "lifo"]),
    ("Queues", ["queue", "deque", "fifo", "priority queue", "heapq"]),
    ("Trees", ["binary tree", "treenode", "bst", "inorder", "preorder", "postorder"]),
    ("Graphs", ["graph", "bfs", "dfs", "adjacency", "topological", "dijkstra"]),
    ("Dynamic Programming", ["dynamic programming", "dp[", "memoiz", "knapsack", "fibonacci"]),
    ("Recursion", ["recursion", "recursive", "base case"]),
    ("Backtracking", ["backtrack", "permutations", "subsets", "n-queens"]),
    ("Greedy Algorithms", ["container with most water", "maxwater", "maxarea", "greedy", "interval"]),
    ("Matrix", ["matrix", "grid", "accounts[i][j]", "m x n"]),
    ("Math", ["fizz buzz", "steps to reduce", "number of steps", "modulo", "divisible", "prime", "gcd"]),
    ("Bit Manipulation", ["bitwise", "xor", "bit manipulation", ">>", "<<"]),
]


def normalize_language(raw: Optional[str]) -> str:
    if not raw:
        return "Unknown"
    cleaned = raw.strip().lower()
    return LANGUAGE_ALIASES.get(cleaned, raw.strip().title())


def slug_to_title(slug: str) -> str:
    cleaned = re.sub(r"-+\d+$", "", slug.strip())
    cleaned = re.sub(r"\d+$", "", cleaned) if not cleaned.isdigit() else cleaned
    words = [w for w in cleaned.split("-") if w]
    return " ".join(w.capitalize() for w in words) if words else slug


def normalize_concept_key(title: str) -> str:
    """Create strict canonical title key for verified cross-platform identity matching."""
    lowered = title.lower().strip()
    lowered = re.sub(r"[^a-z0-9\s]", " ", lowered)
    lowered = re.sub(r"\s+", " ", lowered).strip()
    return lowered


def extract_explicit_topics(text: str) -> List[str]:
    """Extract explicit topic tags only if clearly labeled in the source markdown/README."""
    patterns = [
        r"\*\*(?:Topic\s*Tags?|Topics?|Tags?)\s*:?\*\*\s*:?\s*([^\n]+)",
        r"^(?:Topic\s*Tags?|Topics?|Tags?)\s*:\s*([^\n]+)",
    ]
    for pattern in patterns:
        match = re.search(pattern, text, re.IGNORECASE | re.MULTILINE)
        if match:
            raw_items = re.split(r"[,|;]", match.group(1))
            topics = [re.sub(r"[`*_\[\]]", "", item).strip() for item in raw_items]
            topics = [t for t in topics if t and t.lower() not in {"none", "n/a", "-"}]
            if topics:
                return list(dict.fromkeys(topics))
    return []


def detect_topics(title: str, slug: str, content: str, explicit_topics: List[str]) -> Tuple[List[str], str]:
    """Return (topics_list, topics_source) distinguishing explicit tags from keyword/pattern detection."""
    if explicit_topics:
        return explicit_topics, "explicit"

    haystack = f"{title} {slug} {content}".lower()
    matched: List[str] = []
    for topic, keywords in TOPIC_RULES:
        if any(kw in haystack for kw in keywords):
            matched.append(topic)

    if matched:
        return matched[:4], "detected"
    return [], "none"


def clean_url(url: str) -> str:
    return url.strip().rstrip(").,;\"'")


def is_leetcode_folder(entry: Path) -> bool:
    """Determine if a root directory is a LeetCode problem folder."""
    if not entry.is_dir():
        return False
    name = entry.name
    if name.startswith(".") or name in IGNORED_DIRS:
        return False

    has_code = any(
        f.is_file() and f.suffix.lower() in LANGUAGE_BY_EXT
        for f in entry.iterdir()
    )
    readme = entry / "README.md"
    has_lc_readme = False
    if readme.is_file():
        content = readme.read_text(encoding="utf-8", errors="replace")
        if "leetcode.com/problems" in content.lower() or "img.shields.io/badge/difficulty-" in content.lower():
            has_lc_readme = True

    looks_like_problem_dir = bool(re.match(r"^\d+-[a-z0-9-]+$", name, re.IGNORECASE))
    return has_code or has_lc_readme or looks_like_problem_dir


def is_gfg_markdown_file(entry: Path) -> bool:
    """Determine if a root-level file is a GeeksforGeeks problem Markdown file."""
    if not entry.is_file():
        return False
    if entry.suffix.lower() != ".md":
        return False
    if entry.name.lower() in IGNORED_ROOT_MD:
        return False
    return True


def parse_leetcode_folder(
    folder: Path,
    file_commits: Dict[str, List[CommitEvent]],
) -> Dict[str, Any]:
    """Parse a LeetCode problem folder into a normalized record."""
    folder_name = folder.name
    warnings: List[str] = []

    # Folder naming: e.g. 1-two-sum or custom-slug
    m_folder = re.match(r"^(\d+)-(.+)$", folder_name)
    folder_id = m_folder.group(1) if m_folder else None
    folder_slug = m_folder.group(2) if m_folder else folder_name

    readme_path = folder / "README.md"
    readme_text = ""
    if readme_path.is_file():
        readme_text = readme_path.read_text(encoding="utf-8", errors="replace")
    else:
        warnings.append("Missing README.md")

    # Extract URL & Title from README
    question_url: Optional[str] = None
    title: Optional[str] = None
    url_slug: Optional[str] = None

    html_link = re.search(
        r'<a[^>]+href=["\'](https?://leetcode\.com/problems/([^/"\'?#]+)/?)["\'][^>]*>(.*?)</a>',
        readme_text,
        re.IGNORECASE | re.DOTALL,
    )
    if html_link:
        question_url = clean_url(html_link.group(1))
        url_slug = html_link.group(2).strip()
        raw_title = re.sub(r"<[^>]+>", "", html_link.group(3))
        title = html.unescape(raw_title).strip()
    else:
        md_link = re.search(
            r'\[([^\]]+)\]\((https?://leetcode\.com/problems/([^/)\s?#]+)/?[^)]*)\)',
            readme_text,
            re.IGNORECASE,
        )
        if md_link:
            title = html.unescape(md_link.group(1)).strip()
            question_url = clean_url(md_link.group(2))
            url_slug = md_link.group(3).strip()

    if not title:
        h_match = re.search(r"^#{1,2}\s+(.+)$", readme_text, re.MULTILINE)
        if h_match:
            title = re.sub(r"^\d+\.\s*", "", h_match.group(1)).strip()
        else:
            title = slug_to_title(folder_slug)
            warnings.append("Title inferred from folder name")

    # Extract Difficulty
    difficulty = "Unknown"
    diff_badge = re.search(
        r"Difficulty[-:\s'\"]+(Easy|Medium|Hard)",
        readme_text,
        re.IGNORECASE,
    )
    if diff_badge:
        difficulty = diff_badge.group(1).capitalize()
    else:
        warnings.append("Missing difficulty metadata")

    # Extract explicit submission date if ever present in README
    explicit_date: Optional[str] = None
    date_match = re.search(
        r"(?:Submitted|Submission\s*Date)\s*:?\s*\*?\*?\s*(\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}:\d{2})?)",
        readme_text,
        re.IGNORECASE,
    )
    if date_match:
        explicit_date = date_match.group(1).strip()

    # Discover solution files
    solution_files: List[Path] = sorted(
        [
            f
            for f in folder.iterdir()
            if f.is_file() and f.suffix.lower() in LANGUAGE_BY_EXT
        ],
        key=lambda p: p.name.lower(),
    )

    languages: List[str] = []
    solution_rel_paths: List[str] = []
    primary_code_snippet = ""
    non_empty_solution = False

    for sf in solution_files:
        rel_path = f"{folder_name}/{sf.name}"
        solution_rel_paths.append(rel_path)
        lang = LANGUAGE_BY_EXT.get(sf.suffix.lower(), "Unknown")
        if lang not in languages:
            languages.append(lang)
        content = sf.read_text(encoding="utf-8", errors="replace")
        if content.strip():
            non_empty_solution = True
            if not primary_code_snippet:
                primary_code_snippet = content

    if not solution_files:
        warnings.append("No solution code file found")
    elif not non_empty_solution:
        warnings.append("Solution file is empty")

    # Git commit history for solution files
    commit_events = get_folder_solution_commits(file_commits, folder_name, solution_rel_paths)
    leetsync_commits = [c for c in commit_events if c.is_leetsync]

    # Determine status without fabricating acceptance
    if not non_empty_solution:
        status = "Incomplete"
    elif leetsync_commits:
        status = "Accepted"
    else:
        status = "Solved"

    # Determine activity date & source
    submission_date: Optional[str] = None
    submitted_at: Optional[str] = None
    activity_date_source = "unknown"

    if explicit_date:
        submitted_at = explicit_date
        submission_date = explicit_date[:10]
        activity_date_source = "verified_submission"
    elif commit_events:
        # Use latest solution commit for latest activity, keep full commit history
        latest_commit = commit_events[-1]
        submitted_at = latest_commit.committed_at
        submission_date = latest_commit.date
        activity_date_source = "git_commit"
    else:
        warnings.append("No verified submission date or git commit history")

    # Extract explicit time/space complexity if present in README or code comments
    time_complexity: Optional[str] = None
    space_complexity: Optional[str] = None
    tc_match = re.search(
        r"(?:Time\s*Complexity)\s*:?\s*\*?\*?\s*(O\([^)\n]+\))",
        readme_text + "\n" + primary_code_snippet,
        re.IGNORECASE,
    )
    if tc_match:
        time_complexity = tc_match.group(1).strip()
    sc_match = re.search(
        r"(?:(?:Auxiliary\s+)?Space\s*Complexity)\s*:?\s*\*?\*?\s*(O\([^)\n]+\))",
        readme_text + "\n" + primary_code_snippet,
        re.IGNORECASE,
    )
    if sc_match:
        space_complexity = sc_match.group(1).strip()

    explicit_topics = extract_explicit_topics(readme_text)
    topics, topics_source = detect_topics(
        title,
        url_slug or folder_slug,
        readme_text + "\n" + primary_code_snippet,
        explicit_topics,
    )

    submissions_list: List[Dict[str, Any]] = []
    for idx, c in enumerate(commit_events, start=1):
        submissions_list.append(
            {
                "index": idx,
                "language": languages[0] if languages else "Unknown",
                "submitted_at": c.committed_at,
                "date": c.date,
                "status": "Accepted" if c.is_leetsync else "Committed",
                "marks": None,
                "source": "git_commit",
                "commit_hash": c.commit_hash[:8],
                "runtime": c.runtime,
                "runtime_percentile": c.runtime_percentile,
                "memory": c.memory,
                "memory_percentile": c.memory_percentile,
            }
        )

    latest_leetsync = leetsync_commits[-1] if leetsync_commits else None

    problem_id = folder_id or (url_slug or folder_slug)
    record_id = f"leetcode-{problem_id}"

    return {
        "id": record_id,
        "platform": "LeetCode",
        "problem_id": str(problem_id),
        "slug": url_slug or folder_slug,
        "title": title,
        "display_subtitle": None,
        "concept_key": normalize_concept_key(title),
        "difficulty": difficulty,
        "language": languages[0] if languages else "Unknown",
        "languages": languages,
        "status": status,
        "submission_date": submission_date,
        "submitted_at": submitted_at,
        "activity_date_source": activity_date_source,
        "question_url": question_url,
        "solution_path": solution_rel_paths[0] if solution_rel_paths else folder_name,
        "solution_files": solution_rel_paths,
        "readme_path": f"{folder_name}/README.md" if readme_path.is_file() else None,
        "topics": topics,
        "topics_source": topics_source,
        "marks": None,
        "accepted_solutions_count": len(leetsync_commits) if leetsync_commits else (1 if non_empty_solution else 0),
        "total_submissions": len(submissions_list) if submissions_list else (1 if non_empty_solution else 0),
        "time_complexity": time_complexity,
        "space_complexity": space_complexity,
        "runtime": latest_leetsync.runtime if latest_leetsync else None,
        "runtime_percentile": latest_leetsync.runtime_percentile if latest_leetsync else None,
        "memory": latest_leetsync.memory if latest_leetsync else None,
        "memory_percentile": latest_leetsync.memory_percentile if latest_leetsync else None,
        "submissions": submissions_list,
        "code_preview": primary_code_snippet[:4000] if primary_code_snippet else None,
        "metadata_warnings": warnings,
    }


def parse_gfg_markdown(
    md_file: Path,
    file_commits: Dict[str, List[CommitEvent]],
) -> Dict[str, Any]:
    """Parse a root-level GeeksforGeeks problem Markdown file."""
    text = md_file.read_text(encoding="utf-8", errors="replace")
    warnings: List[str] = []

    # 1. Title
    title: Optional[str] = None
    h2_match = re.search(r"^#{1,2}\s+(?:\d+\.\s*)?(.+)$", text, re.MULTILINE)
    if h2_match:
        title = h2_match.group(1).strip()
    if not title:
        title = md_file.stem
        warnings.append("Title inferred from filename")

    # 2. Question URL & slug
    question_url: Optional[str] = None
    url_slug: Optional[str] = None
    link_match = re.search(
        r"\[(?:Question\s*Link|Problem\s*Link|Link)\]\((https?://[^\s)]+)\)",
        text,
        re.IGNORECASE,
    )
    if not link_match:
        link_match = re.search(
            r"(https?://(?:www\.)?geeksforgeeks\.org/problems/[^\s)]+)",
            text,
            re.IGNORECASE,
        )
    if link_match:
        question_url = clean_url(link_match.group(1))
        slug_match = re.search(r"/problems/([^/?#]+)", question_url, re.IGNORECASE)
        if slug_match:
            url_slug = slug_match.group(1).strip()
    else:
        warnings.append("Missing GeeksforGeeks question URL")

    # Helpful subtitle when heading was captured generically (e.g. "Easy.md" -> "## 01. Easy")
    display_subtitle: Optional[str] = None
    if title.lower() in {"easy", "medium", "hard", "school", "basic"} and url_slug:
        display_subtitle = slug_to_title(url_slug)
        warnings.append(f"Generic heading '{title}' detected; URL slug indicates '{display_subtitle}'")

    # 3. Difficulty (never guess from title like Easy.md!)
    difficulty = "Unknown"
    diff_match = re.search(
        r"(?:\*\*Difficulty:\*\*|Difficulty\s*:)\s*(Easy|Medium|Hard|Basic|School)",
        text,
        re.IGNORECASE,
    )
    if diff_match:
        raw_diff = diff_match.group(1).capitalize()
        difficulty = "Easy" if raw_diff in {"Basic", "School"} else raw_diff
    else:
        warnings.append("Missing difficulty metadata")

    # 4. Complexity
    time_complexity: Optional[str] = None
    space_complexity: Optional[str] = None
    tc_match = re.search(
        r"\*\*(?:Expected\s+)?Time\s+Complexity:\*\*\s*([^\n]+)",
        text,
        re.IGNORECASE,
    )
    if tc_match:
        time_complexity = tc_match.group(1).strip()

    sc_match = re.search(
        r"\*\*(?:Expected\s+)?(?:Auxiliary\s+)?Space\s+Complexity:\*\*\s*([^\n]+)",
        text,
        re.IGNORECASE,
    )
    if sc_match:
        space_complexity = sc_match.group(1).strip()

    # 5. Parse Solution blocks: #### Solution N (Language)
    sol_header_re = re.compile(r"^####\s+Solution\s+(\d+)\s*(?:\(([^)]+)\))?", re.MULTILINE)
    headers = list(sol_header_re.finditer(text))
    submissions: List[Dict[str, Any]] = []
    languages: List[str] = []
    primary_code: Optional[str] = None

    for i, match in enumerate(headers):
        start = match.end()
        end = headers[i + 1].start() if i + 1 < len(headers) else len(text)
        block = text[start:end]

        sol_index = int(match.group(1))
        header_lang = match.group(2)

        sub_match = re.search(
            r"\*\*Submitted:\*\*\s*(\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}:\d{2})?)",
            block,
            re.IGNORECASE,
        )
        submitted_at = sub_match.group(1).strip() if sub_match else None
        sub_date = submitted_at[:10] if submitted_at else None

        status_match = re.search(r"\*\*Status:\*\*\s*([^\n]+)", block, re.IGNORECASE)
        raw_status = status_match.group(1).strip() if status_match else "Unknown"

        marks_match = re.search(r"\*\*Marks:\*\*\s*(-?\d+(?:\.\d+)?)", block, re.IGNORECASE)
        sol_marks: Optional[float] = None
        if marks_match:
            val = float(marks_match.group(1))
            sol_marks = int(val) if val.is_integer() else val

        code_match = re.search(r"```([a-zA-Z0-9_+#-]*)\n([\s\S]*?)```", block)
        fence_lang = code_match.group(1).strip() if code_match else ""
        code_body = code_match.group(2).strip() if code_match else ""

        lang = normalize_language(header_lang or fence_lang)
        if lang != "Unknown" and lang not in languages:
            languages.append(lang)
        if code_body and primary_code is None:
            primary_code = code_body

        submissions.append(
            {
                "index": sol_index,
                "language": lang,
                "submitted_at": submitted_at,
                "date": sub_date,
                "status": raw_status,
                "marks": sol_marks,
                "source": "verified_submission" if submitted_at else "unknown",
                "code_length": len(code_body),
            }
        )

    # Fallback if no #### Solution headers, check for standalone code fence in incomplete file
    if not submissions:
        code_match = re.search(r"```([a-zA-Z0-9_+#-]*)\n([\s\S]*?)```", text)
        if code_match and code_match.group(1).strip().lower() != "text":
            lang = normalize_language(code_match.group(1))
            if lang != "Unknown":
                languages.append(lang)
            primary_code = code_match.group(2).strip()
            warnings.append("Incomplete GFG submission block (no Solution header)")
        else:
            warnings.append("No solution blocks found")

    accepted_subs = [
        s for s in submissions
        if str(s.get("status", "")).lower() in {"correct", "accepted", "passed"}
    ]

    # Overall status
    if accepted_subs:
        overall_status = "Accepted"
    elif submissions or primary_code:
        overall_status = "Unverified"
        warnings.append("Solution present without verified Correct/Accepted status")
    else:
        overall_status = "Incomplete"

    # Marks: sum positive marks (GFG awards marks once per problem on first AC, 0 on repeats)
    numeric_marks = [s["marks"] for s in submissions if isinstance(s.get("marks"), (int, float))]
    total_marks: Optional[int | float] = None
    if numeric_marks:
        summed = sum(numeric_marks)
        total_marks = int(summed) if float(summed).is_integer() else summed

    # Dates: prefer verified submission timestamps; fallback only to git commit (clearly labeled)
    verified_dates = sorted(
        [s["submitted_at"] for s in submissions if s.get("submitted_at")],
    )
    submission_date: Optional[str] = None
    submitted_at: Optional[str] = None
    activity_date_source = "unknown"

    rel_path = md_file.name
    commits = file_commits.get(rel_path, [])

    if verified_dates:
        submitted_at = verified_dates[-1]  # Latest verified submission
        submission_date = submitted_at[:10]
        activity_date_source = "verified_submission"
    elif commits:
        submitted_at = commits[-1].committed_at
        submission_date = commits[-1].date
        activity_date_source = "git_commit"
        warnings.append("No embedded submission timestamp; using git commit date")
    else:
        warnings.append("No verified submission date or git commit history")

    # Concept key uses subtitle if heading was generic like "Easy"
    concept_title = display_subtitle or title
    problem_id = url_slug or re.sub(r"[^a-z0-9]+", "-", md_file.stem.lower()).strip("-")
    record_id = f"gfg-{problem_id}"

    explicit_topics = extract_explicit_topics(text)
    topics, topics_source = detect_topics(
        concept_title,
        url_slug or md_file.stem,
        text,
        explicit_topics,
    )

    return {
        "id": record_id,
        "platform": "GeeksforGeeks",
        "problem_id": problem_id,
        "slug": url_slug or problem_id,
        "title": title,
        "display_subtitle": display_subtitle,
        "concept_key": normalize_concept_key(concept_title),
        "difficulty": difficulty,
        "language": languages[0] if languages else "Unknown",
        "languages": languages,
        "status": overall_status,
        "submission_date": submission_date,
        "submitted_at": submitted_at,
        "activity_date_source": activity_date_source,
        "question_url": question_url,
        "solution_path": rel_path,
        "solution_files": [rel_path],
        "readme_path": rel_path,
        "topics": topics,
        "topics_source": topics_source,
        "marks": total_marks,
        "accepted_solutions_count": len(accepted_subs),
        "total_submissions": len(submissions),
        "time_complexity": time_complexity,
        "space_complexity": space_complexity,
        "runtime": None,
        "runtime_percentile": None,
        "memory": None,
        "memory_percentile": None,
        "submissions": submissions,
        "code_preview": primary_code[:4000] if primary_code else None,
        "metadata_warnings": warnings,
    }
