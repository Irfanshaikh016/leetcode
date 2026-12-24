import { useMemo, useState } from 'react';
import {
  Award,
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Flame,
  GitBranch,
  Search,
  Trophy,
  UserCheck,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { GfgProfileData } from '../types/dashboard';
import { formatShortDate, formatSyncTimestamp } from '../utils/formatters';

interface GfgProfileSectionProps {
  profile: GfgProfileData;
  repoUrl: string;
  defaultBranch: string;
}

type GfgDifficultyTier = 'School' | 'Basic' | 'Easy' | 'Medium' | 'Hard';

const GFG_DIFF_SPECS: Array<{ key: GfgDifficultyTier; color: string; badge: string }> = [
  {
    key: 'School',
    color: '#64748B',
    badge: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  },
  {
    key: 'Basic',
    color: '#38BDF8',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  },
  {
    key: 'Easy',
    color: '#22C55E',
    badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  },
  {
    key: 'Medium',
    color: '#F59E0B',
    badge: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  },
  {
    key: 'Hard',
    color: '#EF4444',
    badge: 'bg-red-500/15 text-red-400 border-red-500/30',
  },
];

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function getCellClass(count: number): string {
  if (count <= 0) return 'bg-[#0D0D0D] border-[#262626]';
  if (count === 1) return 'bg-emerald-900 border-emerald-700';
  if (count === 2) return 'bg-emerald-600 border-emerald-500';
  return 'bg-emerald-400 border-emerald-300';
}

export function GfgProfileSection({ profile, repoUrl, defaultBranch }: GfgProfileSectionProps) {
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | GfgDifficultyTier>('All');
  const [search, setSearch] = useState('');
  const [hoveredCell, setHoveredCell] = useState<{ date: string; count: number } | null>(null);

  const chartData = useMemo(
    () =>
      GFG_DIFF_SPECS.map((spec) => ({
        name: spec.key,
        value: profile.difficulty_counts[spec.key] ?? 0,
        color: spec.color,
      })).filter((d) => d.value > 0),
    [profile.difficulty_counts]
  );

  const monthlyCalendar = useMemo(() => {
    const year = profile.heatmap_year || new Date().getFullYear();
    return MONTH_NAMES.map((monthName, monthIdx) => {
      const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
      const firstWeekday = new Date(year, monthIdx, 1).getDay(); // 0=Sun..6=Sat
      const cells: Array<{ date: string; count: number } | null> = [];
      for (let pad = 0; pad < firstWeekday; pad++) {
        cells.push(null);
      }
      for (let day = 1; day <= daysInMonth; day++) {
        const mm = String(monthIdx + 1).padStart(2, '0');
        const dd = String(day).padStart(2, '0');
        const iso = `${year}-${mm}-${dd}`;
        cells.push({ date: iso, count: profile.daily_submissions[iso] ?? 0 });
      }
      return { monthName, cells };
    });
  }, [profile.daily_submissions, profile.heatmap_year]);

  const filteredProblems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return profile.solved_problems.filter((p) => {
      if (difficultyFilter !== 'All' && p.raw_difficulty !== difficultyFilter) return false;
      if (q) {
        const hay = `${p.title} ${p.slug} ${p.gfg_id} ${p.raw_difficulty}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [profile.solved_problems, difficultyFilter, search]);

  const inRepoCount = profile.solved_problems.filter((p) => p.in_repository).length;

  const formatVal = (v: number | string | null | undefined, suffix = ''): string => {
    if (v === null || v === undefined) return 'Unavailable';
    return `${v}${suffix}`;
  };

  const syncLabel =
    profile.source_status === 'live'
      ? 'Live Sync'
      : profile.source_status === 'cached'
      ? 'Cached Fallback'
      : 'Unavailable';

  const lastOk = profile.sync_metadata?.last_successful_at ?? profile.fetched_at;

  return (
    <div className="space-y-6">
      {/* Profile Identity Header */}
      <section className="card-surface p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-[#0D0D0D] border border-emerald-500/30 flex items-center justify-center overflow-hidden shrink-0">
              {profile.profile_image_url ? (
                <img
                  src={profile.profile_image_url}
                  alt={profile.name}
                  className="h-12 w-12 object-contain"
                />
              ) : (
                <UserCheck className="w-6 h-6 text-emerald-400" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-lg sm:text-xl font-semibold text-neutral-100">
                  {profile.name}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                  @{profile.handle}
                </span>
                <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-[#0D0D0D] border border-[#262626] text-neutral-300">
                  {syncLabel}
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-1">
                Synced from GeeksforGeeks Coding Score &amp; Activity · Last successful update:{' '}
                <span className="font-mono text-neutral-300">
                  {lastOk ? formatSyncTimestamp(lastOk) : 'Unavailable'}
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
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 transition-colors self-start md:self-auto"
          >
            Open GeeksforGeeks Profile
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* 6 Profile KPIs */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-[#0D0D0D] border border-[#262626] rounded-xl p-3.5">
            <div className="flex items-center justify-between text-[11px] text-neutral-400">
              <span>Coding Score</span>
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="text-2xl font-mono font-semibold text-neutral-100 mt-1.5">
              {formatVal(profile.coding_score)}
            </div>
            <div className="text-[11px] text-neutral-500 mt-0.5">
              Monthly: {formatVal(profile.monthly_score)}
            </div>
          </div>

          <div className="bg-[#0D0D0D] border border-[#262626] rounded-xl p-3.5">
            <div className="flex items-center justify-between text-[11px] text-neutral-400">
              <span>Problems Solved</span>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="text-2xl font-mono font-semibold text-emerald-400 mt-1.5">
              {formatVal(profile.total_problems_solved)}
            </div>
            <div className="text-[11px] text-neutral-500 mt-0.5">
              {inRepoCount} pushed to GitHub
            </div>
          </div>

          <div className="bg-[#0D0D0D] border border-[#262626] rounded-xl p-3.5">
            <div className="flex items-center justify-between text-[11px] text-neutral-400">
              <span>POTD Streak</span>
              <Flame className="w-3.5 h-3.5 text-orange-400" />
            </div>
            <div className="text-2xl font-mono font-semibold text-neutral-100 mt-1.5">
              {formatVal(profile.potd_current_streak, 'd')}
            </div>
            <div className="text-[11px] text-neutral-500 mt-0.5">
              Longest: {formatVal(profile.potd_longest_streak, 'd')}
            </div>
          </div>

          <div className="bg-[#0D0D0D] border border-[#262626] rounded-xl p-3.5">
            <div className="flex items-center justify-between text-[11px] text-neutral-400">
              <span>POTDs Solved</span>
              <CalendarDays className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="text-2xl font-mono font-semibold text-neutral-100 mt-1.5">
              {formatVal(profile.potd_solved)}
            </div>
            <div className="text-[11px] text-neutral-500 mt-0.5">Problem of the Day</div>
          </div>

          <div className="bg-[#0D0D0D] border border-[#262626] rounded-xl p-3.5">
            <div className="flex items-center justify-between text-[11px] text-neutral-400">
              <span>Institute Rank</span>
              <Award className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="text-2xl font-mono font-semibold text-neutral-100 mt-1.5">
              {profile.institute_rank ?? 'N/A'}
            </div>
            <div className="text-[11px] text-neutral-500 mt-0.5">
              {profile.institute_name ?? 'No institute set'}
            </div>
          </div>

          <div className="bg-[#0D0D0D] border border-[#262626] rounded-xl p-3.5">
            <div className="flex items-center justify-between text-[11px] text-neutral-400">
              <span>Articles</span>
              <FileText className="w-3.5 h-3.5 text-neutral-400" />
            </div>
            <div className="text-2xl font-mono font-semibold text-neutral-100 mt-1.5">
              {formatVal(profile.articles_published)}
            </div>
            <div className="text-[11px] text-neutral-500 mt-0.5">Published</div>
          </div>
        </div>
      </section>

      {/* Problems Overview Donut + Year Submissions Calendar */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <section className="card-surface p-5">
          <h3 className="text-base font-semibold text-neutral-100">Problems Overview</h3>
          <p className="text-xs text-neutral-400 mt-0.5">
            Distribution across GeeksforGeeks difficulty tiers
          </p>

          <div className="h-48 mt-3">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={76}
                  paddingAngle={3}
                >
                  {chartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#171717',
                    border: '1px solid #262626',
                    borderRadius: '8px',
                    color: '#f5f5f5',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2.5 mt-2">
            {GFG_DIFF_SPECS.map((spec) => {
              const count = profile.difficulty_counts[spec.key];
              const total = profile.total_problems_solved ?? 0;
              const pct =
                total > 0 && count !== null && count !== undefined
                  ? Math.round((count / total) * 100)
                  : 0;
              return (
                <div key={spec.key} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-300 font-medium">{spec.key}</span>
                    <span className="font-mono text-neutral-400">
                      {count !== null && count !== undefined ? `${count} (${pct}%)` : 'Unavailable'}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#0D0D0D] border border-[#262626] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, backgroundColor: spec.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card-surface p-5 xl:col-span-2 flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-neutral-100">
                  {profile.year_submissions_count !== null
                    ? `${profile.year_submissions_count} Submissions in Year ${profile.heatmap_year}`
                    : `Submissions in Year ${profile.heatmap_year} (Unavailable)`}
                </h3>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Daily submission heatmap from your GeeksforGeeks profile
                </p>
              </div>
              <span className="text-xs font-mono px-2.5 py-1 rounded-md bg-[#0D0D0D] border border-[#262626] text-emerald-400 self-start">
                Year {profile.heatmap_year}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {monthlyCalendar.map((month) => (
                <div key={month.monthName} className="space-y-1.5">
                  <div className="text-[11px] font-medium text-neutral-400">{month.monthName}</div>
                  <div className="grid grid-cols-7 gap-[3px]">
                    {month.cells.map((cell, idx) =>
                      cell ? (
                        <button
                          key={cell.date}
                          type="button"
                          onMouseEnter={() => setHoveredCell(cell)}
                          onFocus={() => setHoveredCell(cell)}
                          aria-label={`${cell.date}: ${cell.count} submissions`}
                          className={`w-3 h-3 rounded-[2px] border transition-transform hover:scale-125 ${getCellClass(
                            cell.count
                          )}`}
                        />
                      ) : (
                        <span key={`empty-${idx}`} className="w-3 h-3" />
                      )
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#262626] flex items-center justify-between text-xs text-neutral-400">
            <div>
              {hoveredCell ? (
                <span>
                  <span className="font-mono text-emerald-400">
                    {formatShortDate(hoveredCell.date)}
                  </span>{' '}
                  · <span className="text-neutral-200">{hoveredCell.count}</span> submission
                  {hoveredCell.count === 1 ? '' : 's'}
                </span>
              ) : (
                <span>Hover any date cell to inspect GFG submission activity.</span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-[11px]">
              <span>Less</span>
              {[0, 1, 2, 3].map((v) => (
                <span
                  key={v}
                  className={`w-2.5 h-2.5 rounded-[2px] border inline-block ${getCellClass(v)}`}
                />
              ))}
              <span>More</span>
            </div>
          </div>
        </section>
      </div>

      {/* Solved Problems Breakdown */}
      <section className="card-surface p-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-neutral-100">
              Problems Breakdown ({filteredProblems.length} of {profile.solved_problems.length})
            </h3>
            <p className="text-xs text-neutral-400 mt-0.5">
              Live solved problems synced from GeeksforGeeks and matched against your GitHub repo
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search GFG problem..."
                className="pl-8 pr-3 py-1.5 rounded-lg text-xs bg-[#0D0D0D] border border-[#262626] text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-emerald-500/60"
              />
            </div>

            <select
              aria-label="Filter GFG problems by difficulty"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value as 'All' | GfgDifficultyTier)}
              className="px-3 py-1.5 rounded-lg text-xs bg-[#0D0D0D] border border-[#262626] text-neutral-200 focus:outline-none focus:border-emerald-500/60"
            >
              <option value="All">All Submissions ({profile.solved_problems.length})</option>
              {GFG_DIFF_SPECS.map((spec) => (
                <option key={spec.key} value={spec.key}>
                  {spec.key} ({profile.difficulty_counts[spec.key] ?? 0})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto border border-[#262626] rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0D0D0D] border-b border-[#262626] text-neutral-400 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-3.5 font-medium">Problem</th>
                <th className="py-3 px-3 font-medium">GFG ID</th>
                <th className="py-3 px-3 font-medium">Difficulty</th>
                <th className="py-3 px-3 font-medium">Language</th>
                <th className="py-3 px-3 font-medium">Solved Timestamp</th>
                <th className="py-3 px-3 font-medium">Repo Sync</th>
                <th className="py-3 px-3.5 font-medium text-right">Links</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262626]">
              {filteredProblems.map((prob) => {
                const diffSpec =
                  GFG_DIFF_SPECS.find((s) => s.key === prob.raw_difficulty) ?? GFG_DIFF_SPECS[2];
                const repoFileUrl = prob.repo_solution_path
                  ? `${repoUrl.replace(/\/+$/, '')}/blob/${defaultBranch}/${encodeURIComponent(
                      prob.repo_solution_path
                    )}`
                  : null;

                return (
                  <tr key={prob.gfg_id} className="hover:bg-[#1F1F1F]/70 transition-colors">
                    <td className="py-3 px-3.5 font-medium text-neutral-100">{prob.title}</td>
                    <td className="py-3 px-3 font-mono text-neutral-400">#{prob.gfg_id}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border ${diffSpec.badge}`}
                      >
                        {prob.raw_difficulty}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-neutral-300">{prob.language}</td>
                    <td className="py-3 px-3 font-mono text-neutral-300">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3 h-3 text-neutral-500" />
                        {prob.submitted_at ?? 'Unknown'}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      {prob.in_repository ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] bg-emerald-500/15 text-emerald-300">
                          In GitHub Repo
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] bg-amber-500/15 text-amber-300">
                          Profile Only (Not Pushed)
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {prob.question_url && (
                          <a
                            href={prob.question_url}
                            target="_blank"
                            rel="noreferrer"
                            title="Open GFG Problem"
                            className="p-1.5 rounded-md bg-[#0D0D0D] border border-[#262626] text-neutral-300 hover:text-emerald-400 hover:border-emerald-500/40"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {repoFileUrl && (
                          <a
                            href={repoFileUrl}
                            target="_blank"
                            rel="noreferrer"
                            title="View solution in GitHub repo"
                            className="p-1.5 rounded-md bg-[#0D0D0D] border border-[#262626] text-neutral-300 hover:text-amber-400 hover:border-amber-500/40"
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
      </section>
    </div>
  );
}
