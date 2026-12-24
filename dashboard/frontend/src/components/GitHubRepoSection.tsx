import { Code2, ExternalLink, GitBranch, GitCommit, Layers } from 'lucide-react';
import type { DsaDataset, ProblemRecord } from '../types/dashboard';
import { formatSyncTimestamp } from '../utils/formatters';
import { ContributionHeatmap } from './ContributionHeatmap';
import { ProblemExplorer } from './ProblemExplorer';

interface GitHubRepoSectionProps {
  dataset: DsaDataset;
  onInspectProblem: (problem: ProblemRecord) => void;
}

export function GitHubRepoSection({ dataset, onInspectProblem }: GitHubRepoSectionProps) {
  const ghSync = dataset.synchronization?.github_repository;

  return (
    <div className="space-y-6">
      <section className="card-surface p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="h-12 w-12 rounded-xl bg-[#0D0D0D] border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <GitBranch className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-neutral-100">
                {dataset.metadata.github_username}/{dataset.metadata.repository_name}
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                Repository scan · Last synced:{' '}
                <span className="font-mono text-neutral-200">
                  {formatSyncTimestamp(ghSync?.last_successful_at ?? dataset.metadata.generated_at)}
                </span>
              </p>
            </div>
          </div>

          <a
            href={dataset.metadata.repository_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 self-start md:self-auto"
          >
            Open GitHub Repository
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-[#0D0D0D] border border-[#262626] rounded-xl p-3.5">
            <div className="flex items-center justify-between text-[11px] text-neutral-400">
              <span>Total Repo Solutions</span>
              <GitCommit className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="text-2xl font-mono font-semibold text-neutral-100 mt-1.5">
              {dataset.summary.total_platform_solved}
            </div>
            <div className="text-[11px] text-neutral-500 mt-0.5">
              {dataset.summary.total_submissions_tracked} tracked commits &amp; solutions
            </div>
          </div>

          <div className="bg-[#0D0D0D] border border-[#262626] rounded-xl p-3.5">
            <div className="flex items-center justify-between text-[11px] text-neutral-400">
              <span>LeetCode Folders</span>
              <Code2 className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="text-2xl font-mono font-semibold text-amber-400 mt-1.5">
              {dataset.summary.leetcode_solved}
            </div>
            <div className="text-[11px] text-neutral-500 mt-0.5">
              {dataset.analytics.leetcode.total_commits_tracked} solution commits
            </div>
          </div>

          <div className="bg-[#0D0D0D] border border-[#262626] rounded-xl p-3.5">
            <div className="flex items-center justify-between text-[11px] text-neutral-400">
              <span>GFG Markdown Files</span>
              <Code2 className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="text-2xl font-mono font-semibold text-emerald-400 mt-1.5">
              {dataset.summary.gfg_solved}
            </div>
            <div className="text-[11px] text-neutral-500 mt-0.5">
              {dataset.analytics.geeksforgeeks.accepted_solutions} accepted solutions
            </div>
          </div>

          <div className="bg-[#0D0D0D] border border-[#262626] rounded-xl p-3.5">
            <div className="flex items-center justify-between text-[11px] text-neutral-400">
              <span>Unique Concepts</span>
              <Layers className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="text-2xl font-mono font-semibold text-neutral-100 mt-1.5">
              {dataset.summary.total_unique_concepts}
            </div>
            <div className="text-[11px] text-neutral-500 mt-0.5">
              {dataset.summary.cross_platform_matches.length} cross-platform overlap
            </div>
          </div>
        </div>
      </section>

      <ContributionHeatmap heatmap={dataset.heatmap} />

      <ProblemExplorer
        problems={dataset.problems}
        repoUrl={dataset.metadata.repository_url}
        defaultBranch={dataset.metadata.default_branch}
        onInspectProblem={onInspectProblem}
      />
    </div>
  );
}
