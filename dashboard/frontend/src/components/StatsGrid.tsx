import {
  Activity,
  Award,
  CalendarDays,
  CheckCircle2,
  Code2,
  Flame,
  GitCommit,
  Layers,
} from 'lucide-react';
import type { DatasetSummary } from '../types/dashboard';

interface StatsGridProps {
  summary: DatasetSummary;
}

export function StatsGrid({ summary }: StatsGridProps) {
  const crossMatchCount = summary.cross_platform_matches.length;
  const crossMatchTitles = summary.cross_platform_matches.map((m) => m.title).join(', ');

  const cards = [
    {
      label: 'Platform Solved',
      value: summary.total_platform_solved,
      sub: `${summary.leetcode_solved} LC + ${summary.gfg_solved} GFG records`,
      icon: CheckCircle2,
      accent: 'text-emerald-400',
      badge: 'Total records',
    },
    {
      label: 'Unique Concepts',
      value: summary.total_unique_concepts,
      sub:
        crossMatchCount > 0
          ? `${crossMatchCount} shared (${crossMatchTitles})`
          : 'No cross-platform duplicates',
      icon: Layers,
      accent: 'text-emerald-400',
      badge: 'Deduplicated',
    },
    {
      label: 'LeetCode Solved',
      value: summary.leetcode_solved,
      sub:
        summary.leetcode_profile_solved != null
          ? `${summary.leetcode_profile_solved} on LeetCode profile · ${summary.leetcode_solved} in repo`
          : 'Problem folders scanned',
      icon: Code2,
      accent: 'text-amber-400',
      badge: 'LeetCode',
    },
    {
      label: 'GeeksforGeeks Solved',
      value: summary.gfg_solved,
      sub:
        summary.gfg_profile_solved != null
          ? `${summary.gfg_profile_solved} on GFG profile · ${summary.gfg_coding_score ?? 0} score`
          : `${summary.gfg_marks_earned} GFG marks earned`,
      icon: Award,
      accent: 'text-emerald-400',
      badge: 'GFG',
    },
    {
      label: 'Current Streak',
      value: `${summary.current_streak}d`,
      sub: summary.current_streak > 0 ? 'Active daily run' : 'No submission yesterday/today',
      icon: Flame,
      accent: summary.current_streak > 0 ? 'text-orange-400' : 'text-neutral-400',
      badge: 'Combined',
    },
    {
      label: 'Longest Streak',
      value: `${summary.longest_streak}d`,
      sub: 'Peak consecutive active days',
      icon: Activity,
      accent: 'text-amber-400',
      badge: 'Best run',
    },
    {
      label: 'Total Active Days',
      value: summary.total_active_days,
      sub: 'Verified + commit activity days',
      icon: CalendarDays,
      accent: 'text-emerald-400',
      badge: 'Calendar',
    },
    {
      label: 'Submissions Tracked',
      value: summary.total_submissions_tracked,
      sub: 'Individual solutions & commits',
      icon: GitCommit,
      accent: 'text-red-400',
      badge: 'All events',
    },
  ];

  return (
    <section aria-label="Overall DSA Statistics">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="card-surface p-4 sm:p-5 hover:border-neutral-700 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-medium uppercase tracking-wider text-neutral-400">
                  {card.label}
                </span>
                <div className="p-2 rounded-lg bg-[#0D0D0D] border border-[#262626]">
                  <Icon className={`w-4 h-4 ${card.accent}`} />
                </div>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <span className="text-2xl sm:text-3xl font-semibold font-mono tracking-tight text-neutral-100">
                  {card.value}
                </span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#0D0D0D] border border-[#262626] text-neutral-400">
                  {card.badge}
                </span>
              </div>
              <p className="mt-2 text-xs text-neutral-400 truncate" title={card.sub}>
                {card.sub}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
