import { AlertTriangle, CheckCircle2, Clock, Database, GitBranch } from 'lucide-react';
import type { SourceSyncStatus, SynchronizationState } from '../types/dashboard';
import { formatSyncTimestamp } from '../utils/formatters';

interface SourceSyncStripProps {
  synchronization?: SynchronizationState;
}

function getStatusBadge(sync: SourceSyncStatus) {
  switch (sync.status) {
    case 'live':
      return {
        label: 'Live',
        cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        Icon: CheckCircle2,
      };
    case 'cached':
      return {
        label: sync.cache_status === 'fallback' ? 'Cached Fallback' : 'Cached',
        cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
        Icon: Clock,
      };
    case 'error':
      return {
        label: 'Sync Error',
        cls: 'bg-red-500/15 text-red-300 border-red-500/30',
        Icon: AlertTriangle,
      };
    default:
      return {
        label: 'Unavailable',
        cls: 'bg-neutral-800 text-neutral-400 border-neutral-700',
        Icon: Database,
      };
  }
}

export function SourceSyncStrip({ synchronization }: SourceSyncStripProps) {
  if (!synchronization) return null;

  const sources: Array<{ title: string; sync: SourceSyncStatus }> = [
    { title: 'GitHub Repository', sync: synchronization.github_repository },
    { title: 'LeetCode Profile', sync: synchronization.leetcode_profile },
    { title: 'GeeksforGeeks Profile', sync: synchronization.gfg_profile },
  ];

  return (
    <section
      aria-label="Source Synchronization Status"
      className="grid grid-cols-1 md:grid-cols-3 gap-3"
    >
      {sources.map(({ title, sync }) => {
        const badge = getStatusBadge(sync);
        const Icon = badge.Icon;
        return (
          <div
            key={title}
            className="card-surface px-4 py-3 flex items-center justify-between gap-3"
            title={sync.last_error ?? undefined}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-medium text-neutral-200">
                <GitBranch className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                <span className="truncate">{title}</span>
              </div>
              <div className="text-[11px] text-neutral-400 mt-1 font-mono truncate">
                {sync.last_successful_at
                  ? `Updated ${formatSyncTimestamp(sync.last_successful_at)}`
                  : 'No successful sync yet'}
              </div>
              {sync.last_error && (
                <div className="text-[10px] text-red-400 mt-0.5 truncate" title={sync.last_error}>
                  {sync.last_error}
                </div>
              )}
            </div>

            <span
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border shrink-0 ${badge.cls}`}
            >
              <Icon className="w-3 h-3" />
              {badge.label}
            </span>
          </div>
        );
      })}
    </section>
  );
}
