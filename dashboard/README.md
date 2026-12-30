# Unified DSA Progress Dashboard — Irfan_Shaikh016

A near-real-time, automated developer analytics dashboard inside [`Irfanshaikh016/leetcode`](https://github.com/Irfanshaikh016/leetcode) integrating:

1. **GitHub Repository** (`Irfanshaikh016/leetcode`) — LeetCode solution folders, GeeksforGeeks root Markdown files, and Git commit history
2. **LeetCode Profile** ([`Irfan_Shaikh16`](https://leetcode.com/u/Irfan_Shaikh16/)) — Public GraphQL profile stats, contest metrics, submission calendar, and recent accepted submissions
3. **GeeksforGeeks Profile** ([`irfanshaikh016`](https://www.geeksforgeeks.org/profile/irfanshaikh016?tab=activity)) — Coding Score, difficulty tiers, POTD streak, yearly heatmap, and solved problem matching

---

## Architecture

```text
leetcode/
├── .github/workflows/update-dashboard.yml   # Push + 5-min cron auto-scan, test, build & deploy
├── dashboard/
│   ├── data/
│   │   ├── dsa-data.json                    # Unified repository + external profile dataset
│   │   ├── sync-meta.json                   # Lightweight hash & source sync status for polling
│   │   ├── leetcode-profile.json            # Cached LeetCode profile snapshot
│   │   ├── gfg-profile.json                 # Cached GeeksforGeeks profile snapshot
│   │   ├── dsa-summary.svg                  # Auto-generated dark SVG card for GitHub profile README
│   │   └── schema.json                      # JSON Schema for validation
│   ├── scripts/
│   │   ├── scanner.py                       # Orchestrator, deduplicator, analytics & sync-meta writer
│   │   ├── parsers.py                       # LeetCode folder & GFG Markdown parsers + topic rules
│   │   ├── git_history.py                   # Git commit history & LeetSync stats extractor
│   │   ├── leetcode_profile.py              # Resilient LeetCode GraphQL client + cache fallback
│   │   ├── gfg_profile.py                   # Resilient GFG public API client + slug matcher
│   │   ├── http_utils.py                    # Shared timeout, 429/5xx retry & exponential backoff
│   │   ├── svg_generator.py                 # Dynamic SVG preview card generator
│   │   └── validator.py                     # Dataset invariants & anti-fabrication validator
│   ├── tests/                               # Mocked & scenario pytest suites
│   └── frontend/                            # React + Vite + TypeScript + Tailwind + Recharts
└── ...                                      # Existing LeetCode folders & GFG Markdown files (preserved)
```

---

## Data Flow & Synchronization

1. **GitHub Repository Scan (`scanner.py`, `parsers.py`, `git_history.py`):**
   - Detects added, modified, and deleted LeetCode folders and root-level GFG `.md` files (excluding root `README.md`).
   - Extracts titles, IDs, URLs, languages, complexities, marks, submission timestamps, Git commit dates, and topics.
   - Deduplicates cross-platform overlapping concepts (e.g., `Container With Most Water`) without merging distinct platform records.
2. **LeetCode Profile Retrieval (`leetcode_profile.py`):**
   - Queries LeetCode's public GraphQL endpoint (`https://leetcode.com/graphql`) with timeouts, rate-limit (`HTTP 429`) handling, and exponential backoff.
   - Extracts solved counts, contest rating/ranking, submission calendar, streaks, and recent accepted submissions.
3. **GeeksforGeeks Profile Retrieval (`gfg_profile.py`):**
   - Fetches public profile info (`authapi.geeksforgeeks.org`) and solved submissions + yearly calendar (`practiceapi.geeksforgeeks.org`) with retry and backoff.
   - Enriches repository GFG `.md` records with verified difficulty tiers using normalized slug matching (with false-match prevention).
4. **Failure Handling & Caching:**
   - Every source tracks `last_attempted_at`, `last_successful_at`, `status`, `last_error`, `cache_status`, and `is_stale`.
   - If LeetCode or GFG fails or times out, the last valid cached JSON (`leetcode-profile.json` / `gfg-profile.json`) is preserved rather than zeroing out or fabricating metrics.
5. **Automatic Frontend Updates (Zero Manual Refresh):**
   - The React app polls lightweight `data/sync-meta.json` every 60 seconds (and on tab `visibilitychange`) using `ETag` / `Last-Modified` headers and `dataset_hash` comparison.
   - Full `data/dsa-data.json` is fetched automatically only when a new dataset version is deployed.

---

## Immediate Push Updates vs Scheduled External Sync

- **Immediate GitHub Updates (`push` to `main`):** Whenever you push new or updated LeetCode/GFG solutions to `main`, GitHub Actions triggers immediately, re-scans the repository, validates the JSON, runs `pytest`, commits changed dataset files with `[skip ci]`, builds the frontend, and deploys to GitHub Pages.
- **Scheduled External Profile Sync (`*/5 * * * *`):** Solving a problem directly on LeetCode or GeeksforGeeks does not emit a webhook to GitHub, so the workflow also runs on a 5-minute cron schedule (`*/5 * * * *`, subject to GitHub Actions scheduler queue delays) to pull new external profile activity automatically.
- **Loop Prevention:** `paths-ignore` on generated data files, `[skip ci]` on bot commits, timestamp preservation when data is unchanged, and `concurrency` groups prevent redundant commits and infinite workflow loops.

---

## Local Development & Verification

```bash
# Scan repository (live external fetch)
python dashboard/scripts/scanner.py

# Scan repository offline using cached profiles
python dashboard/scripts/scanner.py --offline-gfg --offline-leetcode

# Run complete test suite
python -m pytest dashboard/tests -v

# Build production frontend
cd dashboard/frontend
npm install
npm run build
```

---

## One-Time GitHub Pages Setup

1. Open **Settings → Pages** in `Irfanshaikh016/leetcode`.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Ensure Actions workflows are enabled under **Settings → Actions → General**.

After this one-time setup, all routine updates and deployments to `https://irfanshaikh016.github.io/leetcode/` happen automatically.

---

## Troubleshooting

- **`Setup GitHub Pages` fails with `Not Found`:** Enable **GitHub Actions** as the Pages source in **Settings → Pages**.
- **External API shows `Cached Fallback`:** LeetCode or GFG temporarily rate-limited or timed out; valid cached stats remain visible until the next successful 5-minute sync.
- **GitHub Actions 5-minute cron delay:** GitHub Actions cron triggers are best-effort and may run every ~5–15 minutes during peak GitHub load; pushes to `main` run immediately.
