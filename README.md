# DSA Solutions & Unified Progress Dashboard

Personal collection of Data Structures & Algorithms solutions across **LeetCode** and **GeeksforGeeks**, paired with an automated analytics dashboard deployed to GitHub Pages.

- **Live Dashboard:** https://irfanshaikh016.github.io/leetcode/
- **LeetCode Profile:** [`Irfan_Shaikh16`](https://leetcode.com/u/Irfan_Shaikh16/)
- **GeeksforGeeks Profile:** [`irfanshaikh016`](https://www.geeksforgeeks.org/profile/irfanshaikh016?tab=activity)

![DSA Progress Summary](./dashboard/data/dsa-summary.svg)

## Repository Structure

```text
.
├── <id>-<problem-slug>/                  # LeetCode problem folders (synced via LeetSync / commits)
├── <Problem Title>.md                    # GeeksforGeeks problem write-ups & solutions
├── .github/workflows/update-dashboard.yml # Automated scan, validation, test, build & Pages deploy
└── dashboard/                            # Scanner, profile sync scripts, tests, and React frontend
```

## Automated Dashboard Pipeline

On every push to `main` (and on a 5-minute schedule via [`.github/workflows/update-dashboard.yml`](./.github/workflows/update-dashboard.yml)), GitHub Actions:

1. Scans LeetCode folders, GeeksforGeeks Markdown files, and Git commit history (`dashboard/scripts/scanner.py`).
2. Syncs public LeetCode (`Irfan_Shaikh16`) and GeeksforGeeks (`irfanshaikh016`) profile stats with cached-data fallback on API failure.
3. Validates the generated JSON dataset against [`dashboard/data/schema.json`](./dashboard/data/schema.json) and runs `pytest`.
4. Rebuilds the React + Vite frontend and deploys to GitHub Pages.

For architecture details, local commands, and troubleshooting, see [`dashboard/README.md`](./dashboard/README.md).
