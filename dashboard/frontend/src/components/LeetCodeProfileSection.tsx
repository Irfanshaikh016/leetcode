import { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  CalendarDays,
  CheckCircle2,
  Code2,
  ExternalLink,
  Flame,
  GitBranch,
  Globe,
  Trophy,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { LeetCodeProfileData } from '../types/dashboard';
import { formatShortDate, formatSyncTimestamp } from '../utils/formatters';

interface LeetCodeProfileSectionProps {
  profile: LeetCodeProfileData;
  repoUrl: string;
  defaultBranch: string;
}

function formatMetric(value: number | null | undefined, suffix = ''): string {
  if (value === null || value === undefined) return 'Unavailable';
  return `${value.toLocaleString()}${suffix}`;
}

export function LeetCodeProfileSection({
  profile,
  repoUrl,
  defaultBranch,
}: LeetCodeProfileSectionProps) {
  const [granularity, setGranularity] = useState<'monthly' | 'weekly'>('monthly');

  const activitySeries = useMemo(
    () => (granularity === 'monthly' ? profile.monthly_activity : profile.weekly_activity),
    [granularity, profile.monthly_activity, profile.weekly_activity]
  );

  const syncedCount = profile.recent_accepted_submissions.filter((s) => s.in_repository).length;

  const statusBadge =
    profile.source_status === 'live'
      ? { text: 'Live Sync', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' }
      : profile.source_status === 'cached'
      ? { text: 'Cached Fallback', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' }
      : { text: 'Unavailable', cls: 'bg-red-500/15 text-red-300 border-red-500/30' };

  const difficultyRows = [
    {
      label: 'Easy',
      value: profile.easy_solved,
      color: 'bg-emerald-500',
      textColor: 'text-emerald-400',
    },
    {
      label: 'Medium',
      value: profile.medium_solved,
      color: 'bg-amber-500',
      textColor: 'text-amber-400',
    },
    {
      label: 'Hard',
      value: profile.hard_solved,
      color: 'bg-red-500',
      textColor: 'text-red-400',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Profile Header */}
      <section className="card-surface p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-[#0D0D0D] border border-amber-500/30 flex items-center justify-center overflow-hidden shrink-0">
              {profile.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.username}
                  className="h-14 w-14 object-cover"
                />
              ) : (
                <Code2 className="w-6 h-6 text-amber-400" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-lg sm:text-xl font-semibold text-neutral-100">
                  {profile.username}
                </h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${statusBadge.cls}`}
                >
                  {statusBadge.text}
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-1">
                LeetCode Public GraphQL Sync · Last successful update:{' '}
                <span className="font-mono text-neutral-200">
                  {profile.sync_metadata?.last_successful_at
                    ? formatSyncTimestamp(profile.sync_metadata.last_successful_at)
                    : 'Unavailable'}
                </span>
              </p>
              {profile.sync_metadata?.last_error && (
                <p className="text-[11px] text-amber-300 mt-0.5">
                  Note: {profile.sync_metadata.last_error}
                </p>
              )}
            </div>
          </div>

          <a
            href={profile.profile_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 transition-colors self-start md:self-auto"
          >
            Open LeetCode Profile
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Profile Stats Cards */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          <div className="bg-[#0D0D0D] border border-[#262626] rounded-xl p-3.5">
            <div className="flex items-center justify-between text-[11px] text-neutral-400">
              <span>Total Solved</span>
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="text-xl font-mono font-semibold text-amber-400 mt-1.5">
              {formatMetric(profile.total_solved)}
            </div>
            <div className="text-[10px] text-neutral-500 mt-0.5">
              {formatMetric(profile.total_ac_submissions)} AC subs
            </div>
          </div>

          <div className="bg-[#0D0D0D] border border-[#262626] rounded-xl p-3.5">
            <div className="text-[11px] text-neutral-400">Easy</div>
            <div className="text-xl font-mono font-semibold text-emerald-400 mt-1.5">
              {formatMetric(profile.easy_solved)}
            </div>
            <div className="text-[10px] text-neutral-500 mt-0.5">Accepted</div>
          </div>

          <div className="bg-[#0D0D0D] border border-[#262626] rounded-xl p-3.5">
            <div className="text-[11px] text-neutral-400">Medium</div>
            <div className="text-xl font-mono font-semibold text-amber-400 mt-1.5">
              {formatMetric(profile.medium_solved)}
            </div>
            <div className="text-[10px] text-neutral-500 mt-0.5">Accepted</div>
          </div>

          <div className="bg-[#0D0D0D] border border-[#262626] rounded-xl p-3.5">
            <div className="text-[11px] text-neutral-400">Hard</div>
            <div className="text-xl font-mono font-semibold text-red-400 mt-1.5">
              {formatMetric(profile.hard_solved)}
            </div>
            <div className="text-[10px] text-neutral-500 mt-0.5">Accepted</div>
          </div>

          <div className="bg-[#0D0D0D] border border-[#262626] rounded-xl p-3.5">
            <div className="flex items-center justify-between text-[11px] text-neutral-400">
              <span>Streak</span>
              <Flame className="w-3.5 h-3.5 text-orange-400" />
            </div>
            <div className="text-xl font-mono font-semibold text-neutral-100 mt-1.5">
              {formatMetric(profile.current_streak, 'd')}
            </div>
            <div className="text-[10px] text-neutral-500 mt-0.5">
              Best: {formatMetric(profile.longest_streak, 'd')}
            </div>
          </div>

          <div className="bg-[#0D0D0D] border border-[#262626] rounded-xl p-3.5">
            <div className="flex items-center justify-between text-[11px] text-neutral-400">
              <span>Active Days</span>
              <CalendarDays className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="text-xl font-mono font-semibold text-neutral-100 mt-1.5">
              {formatMetric(profile.total_active_days)}
            </div>
            <div className="text-[10px] text-neutral-500 mt-0.5">Year {profile.calendar_year}</div>
          </div>

          <div className="bg-[#0D0D0D] border border-[#262626] rounded-xl p-3.5">
            <div className="flex items-center justify-between text-[11px] text-neutral-400">
              <span>Contest</span>
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="text-sm font-mono font-semibold text-neutral-100 mt-2 truncate">
              {profile.contest_rating !== null ? profile.contest_rating : 'N/A'}
            </div>
            <div className="text-[10px] text-neutral-500 mt-1">
              {profile.contest_attended_count !== null
                ? `${profile.contest_attended_count} attended`
                : 'No contests yet'}
            </div>
          </div>

          <div className="bg-[#0D0D0D] border border-[#262626] rounded-xl p-3.5">
            <div className="flex items-center justify-between text-[11px] text-neutral-400">
              <span>Global Rank</span>
              <Globe className="w-3.5 h-3.5 text-neutral-400" />
            </div>
            <div className="text-sm font-mono font-semibold text-neutral-100 mt-2 truncate">
              {profile.global_ranking !== null
                ? `#${profile.global_ranking.toLocaleString()}`
                : 'Unavailable'}
            </div>
            <div className="text-[10px] text-neutral-500 mt-1">
              Rep: {formatMetric(profile.reputation)}
            </div>
          </div>
        </div>
      </section>

      {/* Difficulty & Activity Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section className="card-surface p-5 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-neutral-100">LeetCode Difficulty Mix</h3>
            <p className="text-xs text-neutral-400 mt-0.5">
              Distribution across {formatMetric(profile.total_solved)} accepted problems
            </p>
          </div>
          <div className="space-y-3.5">
            {difficultyRows.map((row) => {
              const total = profile.total_solved ?? 0;
              const pct = total > 0 && row.value !== null ? Math.round((row.value / total) * 100) : 0;
              return (
                <div key={row.label} className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className={`font-semibold ${row.textColor}`}>{row.label}</span>
                    <span className="font-mono text-neutral-300">
                      {row.value !== null ? `${row.value} (${pct}%)` : 'Unavailable'}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#0D0D0D] border border-[#262626] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${row.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="pt-3 border-t border-[#262626] flex items-center justify-between text-xs text-neutral-400">
            <span className="flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-amber-400" />
              Recent AC synced in repo
            </span>
            <span className="font-mono text-neutral-200">
              {syncedCount} / {profile.recent_accepted_submissions.length}
            </span>
          </div>
        </section>

        <section className="card-surface p-5 lg:col-span-2">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-amber-400" />
                <h3 className="text-base font-semibold text-neutral-100">
                  LeetCode Submission Activity
                </h3>
              </div>
              <p className="text-xs text-neutral-400 mt-0.5">
                Aggregated from LeetCode public submission calendar ({profile.calendar_year})
              </p>
            </div>
            <div className="inline-flex rounded-lg bg-[#0D0D0D] border border-[#262626] p-0.5">
              <button
                type="button"
                onClick={() => setGranularity('monthly')}
                className={`px-2.5 py-1 text-[11px] rounded-md ${
                  granularity === 'monthly'
                    ? 'bg-[#262626] text-neutral-100'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setGranularity('weekly')}
                className={`px-2.5 py-1 text-[11px] rounded-md ${
                  granularity === 'weekly'
                    ? 'bg-[#262626] text-neutral-100'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                Weekly
              </button>
            </div>
          </div>

          {activitySeries.length > 0 ? (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activitySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                  <XAxis dataKey="period" stroke="#a3a3a3" fontSize={11} />
                  <YAxis stroke="#a3a3a3" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#171717',
                      border: '1px solid #262626',
                      borderRadius: '8px',
                      color: '#f5f5f5',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Submissions" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-56 flex items-center justify-center text-xs text-neutral-500 border border-[#262626] rounded-xl bg-[#0D0D0D]">
              Submission calendar activity is currently unavailable.
            </div>
          )}
        </section>
      </div>

      {/* Recent Accepted Submissions */}
      <section className="card-surface p-5">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-semibold text-neutral-100">
              Recent Accepted LeetCode Submissions ({profile.recent_accepted_submissions.length})
            </h3>
            <p className="text-xs text-neutral-400 mt-0.5">
              Cross-checked with your GitHub repository folders
            </p>
          </div>
        </div>

        {profile.recent_accepted_submissions.length === 0 ? (
          <div className="py-8 text-center text-xs text-neutral-500 border border-[#262626] rounded-xl bg-[#0D0D0D]">
            Recent accepted submissions are unavailable.
          </div>
        ) : (
          <div className="overflow-x-auto border border-[#262626] rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0D0D0D] border-b border-[#262626] text-neutral-400 uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-3.5 font-medium">Problem</th>
                  <th className="py-3 px-3 font-medium">Submitted Date</th>
                  <th className="py-3 px-3 font-medium">Repo Sync</th>
                  <th className="py-3 px-3.5 font-medium text-right">Links</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#262626]">
                {profile.recent_accepted_submissions.map((sub) => {
                  const repoFileUrl = sub.repo_solution_path
                    ? `${repoUrl.replace(/\/+$/, '')}/blob/${defaultBranch}/${sub.repo_solution_path
                        .split('/')
                        .map((seg) => encodeURIComponent(seg))
                        .join('/')}`
                    : null;

                  return (
                    <tr key={sub.id} className="hover:bg-[#1F1F1F]/70 transition-colors">
                      <td className="py-3 px-3.5 font-medium text-neutral-100">{sub.title}</td>
                      <td className="py-3 px-3 font-mono text-neutral-300">
                        {formatShortDate(sub.date)}
                      </td>
                      <td className="py-3 px-3">
                        {sub.in_repository ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] bg-emerald-500/15 text-emerald-300">
                            In GitHub Repo
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] bg-amber-500/15 text-amber-300">
                            LeetCode Only (Not in Repo)
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <a
                            href={sub.question_url}
                            target="_blank"
                            rel="noreferrer"
                            title="Open on LeetCode"
                            className="p-1.5 rounded-md bg-[#0D0D0D] border border-[#262626] text-neutral-300 hover:text-amber-400"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          {repoFileUrl && (
                            <a
                              href={repoFileUrl}
                              target="_blank"
                              rel="noreferrer"
                              title="View solution on GitHub"
                              className="p-1.5 rounded-md bg-[#0D0D0D] border border-[#262626] text-neutral-300 hover:text-emerald-400"
                            >
                              <GitBranch className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
