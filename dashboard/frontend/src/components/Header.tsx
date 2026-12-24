import { ExternalLink, GitBranch, Github, RefreshCw, Terminal } from 'lucide-react';
import type { DatasetMetadata } from '../types/dashboard';
import { formatSyncTimestamp } from '../utils/formatters';

interface HeaderProps {
  metadata: DatasetMetadata;
  lastClientFetch: string | null;
  isRefreshing: boolean;
  onRefresh: () => void;
}

export function Header({ metadata, lastClientFetch, isRefreshing, onRefresh }: HeaderProps) {
  return (
    <header className="border-b border-[#262626] bg-[#0D0D0D]/95 backdrop-blur sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="h-11 w-11 rounded-xl bg-[#171717] border border-[#262626] flex items-center justify-center text-emerald-400 shrink-0">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-neutral-100">
                  {metadata.display_name}
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  @{metadata.github_username}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
                Unified LeetCode &amp; GeeksforGeeks DSA Progress Analytics
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="text-xs text-neutral-400 bg-[#171717] border border-[#262626] rounded-lg px-3 py-2 flex items-center gap-2">
              <span className="text-neutral-500">Dataset synced:</span>
              <span className="font-mono text-neutral-200">
                {formatSyncTimestamp(metadata.generated_at)}
              </span>
              {lastClientFetch && (
                <span className="hidden lg:inline text-neutral-500 border-l border-[#262626] pl-2">
                  Fetched {formatSyncTimestamp(lastClientFetch)}
                </span>
              )}
            </div>

            <a
              href={metadata.github_profile_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#171717] hover:bg-[#1F1F1F] text-neutral-200 border border-[#262626] transition-colors"
            >
              <Github className="w-3.5 h-3.5 text-neutral-400" />
              Profile
              <ExternalLink className="w-3 h-3 text-neutral-500" />
            </a>

            <a
              href={metadata.repository_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#171717] hover:bg-[#1F1F1F] text-neutral-200 border border-[#262626] transition-colors"
            >
              <GitBranch className="w-3.5 h-3.5 text-emerald-400" />
              {metadata.repository_name}
              <ExternalLink className="w-3 h-3 text-neutral-500" />
            </a>

            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
