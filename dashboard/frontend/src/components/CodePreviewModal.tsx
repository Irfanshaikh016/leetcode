import { AlertTriangle, ExternalLink, GitBranch, X } from 'lucide-react';
import type { ProblemRecord } from '../types/dashboard';
import {
  formatShortDate,
  getActivitySourceLabel,
  getDifficultyBadgeClass,
  getGithubSolutionUrl,
} from '../utils/formatters';

interface CodePreviewModalProps {
  problem: ProblemRecord | null;
  repoUrl: string;
  defaultBranch: string;
  onClose: () => void;
}

export function CodePreviewModal({
  problem,
  repoUrl,
  defaultBranch,
  onClose,
}: CodePreviewModalProps) {
  if (!problem) return null;

  const githubUrl = getGithubSolutionUrl(repoUrl, defaultBranch, problem);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={problem.title}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] overflow-y-auto card-surface p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#262626] pb-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#0D0D0D] border border-[#262626] text-neutral-300">
                {problem.platform}
              </span>
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded border ${getDifficultyBadgeClass(
                  problem.difficulty
                )}`}
              >
                {problem.difficulty}
              </span>
              <span className="text-xs font-mono text-neutral-400">{problem.language}</span>
            </div>
            <h3 className="text-lg font-semibold text-neutral-100 mt-2">
              {problem.title}
              {problem.display_subtitle ? ` — ${problem.display_subtitle}` : ''}
            </h3>
            <p className="text-xs text-neutral-400 mt-0.5 font-mono">{problem.solution_path}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg bg-[#0D0D0D] border border-[#262626] text-neutral-400 hover:text-neutral-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-[#0D0D0D] border border-[#262626] rounded-lg p-3">
            <div className="text-neutral-500">Status</div>
            <div className="font-medium text-emerald-400 mt-0.5">
              {problem.status} ({problem.accepted_solutions_count} AC)
            </div>
          </div>
          <div className="bg-[#0D0D0D] border border-[#262626] rounded-lg p-3">
            <div className="text-neutral-500">Activity Date</div>
            <div className="font-mono text-neutral-200 mt-0.5">
              {formatShortDate(problem.submission_date)}
            </div>
            <div className="text-[10px] text-neutral-500">
              {getActivitySourceLabel(problem.activity_date_source)}
            </div>
          </div>
          <div className="bg-[#0D0D0D] border border-[#262626] rounded-lg p-3">
            <div className="text-neutral-500">Complexity</div>
            <div className="font-mono text-neutral-200 mt-0.5">
              {problem.time_complexity ?? '—'} / {problem.space_complexity ?? '—'}
            </div>
          </div>
          <div className="bg-[#0D0D0D] border border-[#262626] rounded-lg p-3">
            <div className="text-neutral-500">
              {problem.platform === 'GeeksforGeeks' ? 'Marks' : 'LeetSync Stats'}
            </div>
            <div className="font-mono text-neutral-200 mt-0.5">
              {problem.platform === 'GeeksforGeeks'
                ? problem.marks ?? '—'
                : problem.runtime
                ? `${problem.runtime} (${problem.memory})`
                : '—'}
            </div>
          </div>
        </div>

        {problem.metadata_warnings.length > 0 && (
          <div className="mt-4 bg-amber-500/10 border border-amber-500/25 rounded-lg p-3 text-xs text-amber-300">
            <div className="flex items-center gap-1.5 font-medium mb-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              Metadata Notes
            </div>
            <ul className="list-disc list-inside space-y-0.5 text-amber-200/90">
              {problem.metadata_warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        )}

        {problem.submissions.length > 0 && (
          <div className="mt-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">
              Tracked Submissions ({problem.submissions.length})
            </h4>
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {problem.submissions.map((sub) => (
                <div
                  key={`${sub.index}-${sub.submitted_at}`}
                  className="flex flex-wrap items-center justify-between gap-2 bg-[#0D0D0D] border border-[#262626] rounded-lg px-3 py-2 text-xs font-mono"
                >
                  <span className="text-neutral-300">
                    #{sub.index} · {sub.language} · {sub.status}
                  </span>
                  <span className="text-neutral-400">
                    {sub.submitted_at ?? 'Unknown timestamp'}
                    {sub.marks !== null ? ` · ${sub.marks} marks` : ''}
                    {sub.runtime ? ` · ${sub.runtime}` : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {problem.code_preview && (
          <div className="mt-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">
              Solution Code Preview
            </h4>
            <pre className="bg-[#0D0D0D] border border-[#262626] rounded-lg p-3.5 text-xs font-mono text-neutral-200 overflow-x-auto max-h-64">
              <code>{problem.code_preview}</code>
            </pre>
          </div>
        )}

        <div className="mt-5 pt-4 border-t border-[#262626] flex flex-wrap justify-end gap-2.5">
          {problem.question_url && (
            <a
              href={problem.question_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#0D0D0D] hover:bg-[#1F1F1F] text-neutral-200 border border-[#262626]"
            >
              Open Problem
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
          <a
            href={githubUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30"
          >
            <GitBranch className="w-3.5 h-3.5" />
            View on GitHub
          </a>
        </div>
      </div>
    </div>
  );
}
