# Unified DSA Progress Dashboard — Irfan_Shaikh016

A dark-themed developer analytics dashboard built inside [`Irfanshaikh016/leetcode`](https://github.com/Irfanshaikh016/leetcode) to track **LeetCode** and **GeeksforGeeks (GFG)** problem-solving progress directly from repository files and Git history.

## Architecture

```text
leetcode/
├── .github/workflows/update-dashboard.yml   # Auto-scan, test, validate, build & deploy to Pages
├── dashboard/
│   ├── data/
│   │   ├── dsa-data.json                    # Generated unified dataset
│   │   └── schema.json                      # JSON Schema for dataset validation
│   ├── scripts/
│   │   ├── scanner.py                       # Main scanner, deduplicator & statistics engine
│   │   ├── parsers.py                       # LeetCode folder & GFG root Markdown parsers
│   │   ├── git_history.py                   # Git commit history extraction (LeetSync & dates)
│   │   └── validator.py                     # Integrity & anti-fabrication checks
│   ├── tests/
│   │   ├── test_scanner.py                  # Unit & real-world scenario tests
│   │   └── test_validator.py                # Schema & validation invariant tests
│   └── frontend/                            # React + Vite + TypeScript + Tailwind + Recharts
└── ...                                      # Existing LeetCode folders & GFG Markdown files (preserved)
```

## Data Extraction Rules

1. **LeetCode Problem Folders**:
   - Scans root-level problem directories (e.g., `1-two-sum/`, `11-container-with-most-water/`).
   - Extracts title, ID, difficulty badge, question URL, solution file paths, and programming languages.
   - Extracts LeetSync runtime/memory and commit dates from Git history (`activity_date_source: "git_commit"`).
2. **GeeksforGeeks Root Markdown Files**:
   - Scans standalone `.md` files in the repository root (excluding `README.md`).
   - Extracts problem title, question URL, expected time/auxiliary space complexity, all `#### Solution N` entries, verified submission timestamps (`activity_date_source: "verified_submission"`), accepted counts, and marks.
3. **Integrity Rules**:
   - Never modifies existing solution files.
   - Never fabricates missing difficulty, marks, or dates (uses `Unknown` / `null`).
   - Never uses file modification timestamps (`mtime`) or current date as submission dates.
   - Distinguishes platform solved counts from verified cross-platform unique problem concepts.

## Local Development

### 1. Re-scan the Repository & Run Tests

```bash
python dashboard/scripts/scanner.py
python -m pytest dashboard/tests -v
```

### 2. Run the Frontend Locally

```bash
cd dashboard/frontend
npm install
npm run dev
```

For a production build preview locally:

```bash
cd dashboard/frontend
VITE_BASE_PATH=./ npm run build
npm run preview
```

## GitHub Actions Automation

`.github/workflows/update-dashboard.yml` runs automatically on:
- Pushes to `main` (ignoring its own `[skip ci]` dataset-sync commits)
- Manual dispatch (`workflow_dispatch`)

It checks out full git history (`fetch-depth: 0`), runs `scanner.py`, validates `dsa-data.json` against `schema.json`, runs `pytest`, commits updated dataset JSON if changed, builds the Vite app, and deploys to GitHub Pages.

## GitHub Pages Deployment Setup

1. Push the new `dashboard/` and `.github/workflows/update-dashboard.yml` files to `main`.
2. On GitHub, open **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Trigger the workflow (or push a new LeetCode/GFG solution to `main`).
5. Your live dashboard will be published at:
   `https://irfanshaikh016.github.io/leetcode/`

## Note on Live Detection

GitHub Actions updates the dashboard **after you push commits to `main` on GitHub**. Unpushed local files are detected when you run `python dashboard/scripts/scanner.py` locally, and appear on the live GitHub Pages site once pushed and deployed.
