import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Clock, Cpu, Layers } from 'lucide-react';
import type { AnalyticsData } from '../types/dashboard';
import { formatShortDate, getDifficultyBadgeClass } from '../utils/formatters';

interface PlatformAnalyticsProps {
  analytics: AnalyticsData;
}

type AnalyticsTab = 'combined' | 'leetcode' | 'gfg';
type TrendGranularity = 'monthly' | 'weekly';

const DARK_TOOLTIP_STYLE = {
  backgroundColor: '#171717',
  border: '1px solid #262626',
  borderRadius: '8px',
  color: '#f5f5f5',
  fontSize: '12px',
};

const PIE_COLORS = ['#22C55E', '#F59E0B', '#EF4444', '#737373', '#38BDF8', '#A78BFA'];

export function PlatformAnalytics({ analytics }: PlatformAnalyticsProps) {
  const [tab, setTab] = useState<AnalyticsTab>('combined');
  const [trendGranularity, setTrendGranularity] = useState<TrendGranularity>('monthly');

  const trendData =
    trendGranularity === 'monthly'
      ? analytics.combined.monthly_trends
      : analytics.combined.weekly_trends;

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-emerald-400" />
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-neutral-100">
              Platform &amp; Combined Analytics
            </h2>
            <p className="text-xs text-neutral-400">
              Interactive distributions computed from repository metadata
            </p>
          </div>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[#171717] border border-[#262626] self-start">
          {(
            [
              { id: 'combined', label: 'Combined Overview' },
              { id: 'leetcode', label: 'LeetCode' },
              { id: 'gfg', label: 'GeeksforGeeks' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                tab === item.id
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'text-neutral-400 hover:text-neutral-200 border border-transparent'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'combined' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* LeetCode vs GFG + Difficulty comparison */}
          <div className="card-surface p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold text-neutral-100">
                  LeetCode vs GeeksforGeeks by Difficulty
                </h3>
                <p className="text-xs text-neutral-400">
                  Platform-separated breakdown ({analytics.leetcode.total_solved} LC vs{' '}
                  {analytics.geeksforgeeks.total_solved} GFG)
                </p>
              </div>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.combined.difficulty_comparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                  <XAxis dataKey="difficulty" stroke="#a3a3a3" fontSize={12} />
                  <YAxis stroke="#a3a3a3" fontSize={12} allowDecimals={false} />
                  <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="LeetCode" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="GeeksforGeeks" fill="#22C55E" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Monthly / Weekly solving trends */}
          <div className="card-surface p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-neutral-100">Solving Trends</h3>
                <p className="text-xs text-neutral-400">
                  Problems solved per {trendGranularity === 'monthly' ? 'month' : 'ISO week'}
                </p>
              </div>
              <div className="inline-flex rounded-lg bg-[#0D0D0D] border border-[#262626] p-0.5">
                <button
                  type="button"
                  onClick={() => setTrendGranularity('monthly')}
                  className={`px-2.5 py-1 text-[11px] rounded-md ${
                    trendGranularity === 'monthly'
                      ? 'bg-[#262626] text-neutral-100'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setTrendGranularity('weekly')}
                  className={`px-2.5 py-1 text-[11px] rounded-md ${
                    trendGranularity === 'weekly'
                      ? 'bg-[#262626] text-neutral-100'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  Weekly
                </button>
              </div>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                  <XAxis dataKey="period" stroke="#a3a3a3" fontSize={11} />
                  <YAxis stroke="#a3a3a3" fontSize={12} allowDecimals={false} />
                  <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line
                    type="monotone"
                    dataKey="LeetCode"
                    stroke="#F59E0B"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="GeeksforGeeks"
                    stroke="#22C55E"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="total"
                    name="Combined"
                    stroke="#EF4444"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={{ r: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Topic-wise progress */}
          <div className="card-surface p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold text-neutral-100">Topic-Wise Progress</h3>
                <p className="text-xs text-neutral-400">
                  Auto-detected DSA patterns where explicit tags are absent
                </p>
              </div>
              <Layers className="w-4 h-4 text-neutral-500" />
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.combined.topic_progress}
                  layout="vertical"
                  margin={{ left: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                  <XAxis type="number" stroke="#a3a3a3" fontSize={12} allowDecimals={false} />
                  <YAxis type="category" dataKey="topic" stroke="#d4d4d4" fontSize={11} width={110} />
                  <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="LeetCode" stackId="a" fill="#F59E0B" />
                  <Bar dataKey="GeeksforGeeks" stackId="a" fill="#22C55E" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Language-wise progress */}
          <div className="card-surface p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold text-neutral-100">Language-Wise Progress</h3>
                <p className="text-xs text-neutral-400">Languages across LeetCode &amp; GFG solutions</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.combined.language_progress}
                      dataKey="total"
                      nameKey="language"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={3}
                    >
                      {analytics.combined.language_progress.map((entry, idx) => (
                        <Cell key={entry.language} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2.5">
                {analytics.combined.language_progress.map((lang, idx) => (
                  <div
                    key={lang.language}
                    className="flex items-center justify-between bg-[#0D0D0D] border border-[#262626] rounded-lg px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                      />
                      <span className="font-medium text-neutral-200">{lang.language}</span>
                    </div>
                    <span className="font-mono text-neutral-400">
                      {lang.total} ({lang.percentage ?? 100}%) · LC {lang.LeetCode} · GFG {lang.GeeksforGeeks}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'leetcode' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* LeetCode summary & difficulty */}
          <div className="card-surface p-5 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-amber-400">LeetCode Overview</h3>
              <p className="text-xs text-neutral-400 mt-0.5">
                {analytics.leetcode.total_solved} solved · {analytics.leetcode.total_commits_tracked} solution commits tracked
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {(['Easy', 'Medium', 'Hard', 'Unknown'] as const).map((diff) => (
                <div
                  key={diff}
                  className="bg-[#0D0D0D] border border-[#262626] rounded-lg p-3"
                >
                  <div className="text-[11px] text-neutral-500">{diff}</div>
                  <div className="text-xl font-mono font-semibold text-neutral-100 mt-0.5">
                    {analytics.leetcode.difficulty[diff]}
                  </div>
                </div>
              ))}
            </div>
            <div>
              <h4 className="text-xs font-medium text-neutral-300 mb-2">Languages</h4>
              <div className="flex flex-wrap gap-2">
                {analytics.leetcode.languages.map((l) => (
                  <span
                    key={l.name}
                    className="text-xs font-mono px-2.5 py-1 rounded-md bg-[#0D0D0D] border border-[#262626] text-neutral-300"
                  >
                    {l.name}: {l.count}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* LeetCode Topic Distribution */}
          <div className="card-surface p-5">
            <h3 className="text-sm font-semibold text-neutral-100">LeetCode Topic Distribution</h3>
            <p className="text-xs text-neutral-400 mb-3">Detected topics from problem descriptions &amp; code</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.leetcode.topics} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                  <XAxis type="number" stroke="#a3a3a3" fontSize={12} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" stroke="#d4d4d4" fontSize={11} width={105} />
                  <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                  <Bar dataKey="count" name="Problems" fill="#F59E0B" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* LeetCode Recent Problems & LeetSync Metrics */}
          <div className="card-surface p-5">
            <h3 className="text-sm font-semibold text-neutral-100">Recent LeetCode Activity</h3>
            <p className="text-xs text-neutral-400 mb-3">Latest git-tracked submissions &amp; LeetSync stats</p>
            <div className="space-y-2.5">
              {analytics.leetcode.recent_problems.map((p) => (
                <div
                  key={p.id}
                  className="bg-[#0D0D0D] border border-[#262626] rounded-lg p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-neutral-100 truncate">
                      #{p.problem_id} {p.title}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded border text-[10px] font-medium shrink-0 ${getDifficultyBadgeClass(
                        p.difficulty
                      )}`}
                    >
                      {p.difficulty}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-neutral-400 font-mono text-[11px]">
                    <span>{formatShortDate(p.submission_date)}</span>
                    <span>{p.runtime ? `${p.runtime} · ${p.memory}` : p.language}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'gfg' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* GFG Key Metrics & Multi-Accepted */}
          <div className="card-surface p-5 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-emerald-400">GeeksforGeeks Overview</h3>
              <p className="text-xs text-neutral-400 mt-0.5">
                Verified submissions parsed from root Markdown logs
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-[#0D0D0D] border border-[#262626] rounded-lg p-3">
                <div className="text-[11px] text-neutral-500">Problems</div>
                <div className="text-xl font-mono font-semibold text-neutral-100 mt-0.5">
                  {analytics.geeksforgeeks.total_solved}
                </div>
              </div>
              <div className="bg-[#0D0D0D] border border-[#262626] rounded-lg p-3">
                <div className="text-[11px] text-neutral-500">Accepted</div>
                <div className="text-xl font-mono font-semibold text-emerald-400 mt-0.5">
                  {analytics.geeksforgeeks.accepted_solutions}
                </div>
              </div>
              <div className="bg-[#0D0D0D] border border-[#262626] rounded-lg p-3">
                <div className="text-[11px] text-neutral-500">Marks</div>
                <div className="text-xl font-mono font-semibold text-amber-400 mt-0.5">
                  {analytics.geeksforgeeks.marks_earned}
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-medium text-neutral-300 mb-2">
                Multiple Accepted Solutions ({analytics.geeksforgeeks.multiple_accepted_problems.length})
              </h4>
              <div className="space-y-1.5">
                {analytics.geeksforgeeks.multiple_accepted_problems.map((m) => (
                  <div
                    key={m.title}
                    className="flex items-center justify-between bg-[#0D0D0D] border border-[#262626] rounded-lg px-3 py-2 text-xs"
                  >
                    <span className="text-neutral-200 truncate">{m.title}</span>
                    <span className="font-mono text-emerald-400 shrink-0 ml-2">
                      {m.accepted_solutions} AC · {m.marks ?? 0} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Time & Space Complexity Distributions */}
          <div className="card-surface p-5 space-y-5">
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <Clock className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-semibold text-neutral-100">Time Complexity</h3>
              </div>
              <div className="h-36">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.geeksforgeeks.time_complexities}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                    <XAxis dataKey="name" stroke="#a3a3a3" fontSize={12} />
                    <YAxis stroke="#a3a3a3" fontSize={12} allowDecimals={false} />
                    <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                    <Bar dataKey="count" name="Problems" fill="#22C55E" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <Cpu className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-semibold text-neutral-100">Auxiliary Space Complexity</h3>
              </div>
              <div className="h-32">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.geeksforgeeks.space_complexities}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                    <XAxis dataKey="name" stroke="#a3a3a3" fontSize={12} />
                    <YAxis stroke="#a3a3a3" fontSize={12} allowDecimals={false} />
                    <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                    <Bar dataKey="count" name="Problems" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* GFG Recent Submissions & Dates */}
          <div className="card-surface p-5">
            <h3 className="text-sm font-semibold text-neutral-100">GFG Submission Log</h3>
            <p className="text-xs text-neutral-400 mb-3">
              Active dates: {analytics.geeksforgeeks.submission_dates.map(formatShortDate).join(' · ')}
            </p>
            <div className="space-y-2.5">
              {analytics.geeksforgeeks.recent_problems.map((p) => (
                <div
                  key={p.id}
                  className="bg-[#0D0D0D] border border-[#262626] rounded-lg p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-neutral-100 truncate">
                      {p.title}
                      {p.display_subtitle ? ` (${p.display_subtitle})` : ''}
                    </span>
                    <span className="font-mono text-amber-400 shrink-0">
                      {p.marks ?? 0} marks
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-neutral-400 font-mono text-[11px]">
                    <span>{formatShortDate(p.submission_date)}</span>
                    <span>
                      {p.accepted_solutions_count} AC · {p.time_complexity ?? '—'} /{' '}
                      {p.space_complexity ?? '—'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
