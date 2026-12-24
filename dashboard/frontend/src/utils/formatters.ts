import type { ActivityDateSource, Difficulty, ProblemRecord } from '../types/dashboard';

export function formatSyncTimestamp(iso: string | null | undefined): string {
  if (!iso) return 'Unknown';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDate(dateStr: string | null | undefined): string {
  if (!dateStr) return 'Unknown';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);
}

export function getGithubSolutionUrl(
  repoUrl: string,
  branch: string,
  problem: ProblemRecord
): string {
  const cleanRepo = repoUrl.replace(/\/+$/, '');
  const encodedPath = problem.solution_path
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  if (problem.solution_files.length === 0) {
    return `${cleanRepo}/tree/${branch}/${encodedPath}`;
  }
  return `${cleanRepo}/blob/${branch}/${encodedPath}`;
}

export function getDifficultyBadgeClass(difficulty: Difficulty): string {
  switch (difficulty) {
    case 'Easy':
      return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
    case 'Medium':
      return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
    case 'Hard':
      return 'bg-red-500/15 text-red-400 border-red-500/30';
    default:
      return 'bg-neutral-800 text-neutral-400 border-neutral-700';
  }
}

export function getActivitySourceLabel(source: ActivityDateSource): string {
  switch (source) {
    case 'verified_submission':
      return 'Verified Submission';
    case 'git_commit':
      return 'Git Commit';
    default:
      return 'Unknown Date';
  }
}

export const DIFFICULTY_RANK: Record<Difficulty, number> = {
  Easy: 1,
  Medium: 2,
  Hard: 3,
  Unknown: 4,
};
