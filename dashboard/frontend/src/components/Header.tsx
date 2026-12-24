import { Award, Code2, ExternalLink, GitBranch, Radio, Terminal } from 'lucide-react';
import type { DatasetMetadata, SynchronizationState } from '../types/dashboard';
import { formatSyncTimestamp } from '../utils/formatters';

interface HeaderProps {
  metadata: DatasetMetadata;
  synchronization?: SynchronizationState;
  lastCheckedAt: string | null;
  leetcodeUrl: string;
  gfgUrl: string;
}

export function Header({
  metadata,
  synchronization,
  lastCheckedAt,
  leetcodeUrl,
  gfgUrl,
}: HeaderProps) {
  const hasAnyError =
    synchronization?.leetcode_profile?.status === 'error' ||
    synchronization?.gfg_profile?.status === 'error';
  const hasAnyCachedFallback =
    synchronization?.leetcode_profile?.cache_status === 'fallback' ||
    synchronization?.gfg_profile?.cache_status === 'fallback';

  return (
    <header className="border-b border-[#262626] bg-[#0D0D0D]/95 backdrop-blur sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="h-11 w-11 rounded-xl bg-[#171717] border border-[#262626] flex items-center justify-center text-emerald-400 shrink-0">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-neutral-100">
                  Unified DSA Progress Dashboard
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  {metadata.display_name}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
                Automated GitHub Repository, LeetCode &amp; GeeksforGeeks Analytics
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className={`text-xs rounded-lg px-3 py-2 flex items-center gap-2 border ${
                hasAnyError
                  ? 'bg-red-500/10 border-red-500/30 text-red-200'
                  : hasAnyCachedFallback
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                  : 'bg-[#171717] border-[#262626] text-neutral-300'
              }`}
              title={
                lastCheckedAt
                  ? `Auto-sync polls sync-meta.json every 60s. Last checked: ${formatSyncTimestamp(
                      lastCheckedAt
                    )}`
                  : 'Auto-sync enabled'
              }
            >
              <Radio
                className={`w-3.5 h-3.5 ${
                  hasAnyError
                    ? 'text-red-400'
                    : hasAnyCachedFallback
                    ? 'text-amber-400'
                    : 'text-emerald-400 animate-pulse'
                }`}
              />
              <span className="text-neutral-400">Auto-Sync:</span>
              <span className="font-mono text-neutral-100">
                {formatSyncTimestamp(metadata.generated_at)}
              </span>
            </div>

            <a
              href={metadata.repository_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#171717] hover:bg-[#1F1F1F] text-neutral-200 border border-[#262626] transition-colors"
            >
              <GitBranch className="w-3.5 h-3.5 text-emerald-400" />
              GitHub Repo
              <ExternalLink className="w-3 h-3 text-neutral-500" />
            </a>

            <a
              href={leetcodeUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#171717] hover:bg-[#1F1F1F] text-neutral-200 border border-[#262626] transition-colors"
            >
              <Code2 className="w-3.5 h-3.5 text-amber-400" />
              LeetCode
              <ExternalLink className="w-3 h-3 text-neutral-500" />
            </a>

            <a
              href={gfgUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#171717] hover:bg-[#1F1F1F] text-neutral-200 border border-[#262626] transition-colors"
            >
              <Award className="w-3.5 h-3.5 text-emerald-400" />
              GFG Profile
              <ExternalLink className="w-3 h-3 text-neutral-500" />
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
