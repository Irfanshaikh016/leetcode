import { useMemo, useState } from 'react';
import { Calendar, HelpCircle } from 'lucide-react';
import type { HeatmapData, HeatmapDay } from '../types/dashboard';
import { formatShortDate } from '../utils/formatters';

interface ContributionHeatmapProps {
  heatmap: HeatmapData;
}

type ActivityMode = 'combined' | 'verified_submissions' | 'git_commits';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getIntensityClass(count: number): string {
  if (count <= 0) return 'bg-[#0D0D0D] border-[#262626]';
  if (count === 1) return 'bg-emerald-950 border-emerald-800/80';
  if (count === 2) return 'bg-emerald-800 border-emerald-600/80';
  if (count <= 4) return 'bg-emerald-600 border-emerald-400/80';
  return 'bg-emerald-400 border-emerald-300';
}

export function ContributionHeatmap({ heatmap }: ContributionHeatmapProps) {
  const [mode, setMode] = useState<ActivityMode>('combined');
  const [hoveredDay, setHoveredDay] = useState<HeatmapDay | null>(null);

  const weeks = useMemo(() => {
    const cols: HeatmapDay[][] = [];
    for (let i = 0; i < heatmap.days.length; i += 7) {
      cols.push(heatmap.days.slice(i, i + 7));
    }
    return cols;
  }, [heatmap.days]);

  const monthMarkers = useMemo(() => {
    const markers: Array<{ colIndex: number; label: string }> = [];
    let lastMonth = -1;
    weeks.forEach((week, colIndex) => {
      const firstDay = week[0];
      if (!firstDay) return;
      const month = new Date(`${firstDay.date}T00:00:00`).getMonth();
      if (month !== lastMonth) {
        markers.push({ colIndex, label: MONTH_NAMES[month] });
        lastMonth = month;
      }
    });
    return markers;
  }, [weeks]);

  const activeMetrics = heatmap.metrics[mode];

  const getCountForDay = (day: HeatmapDay): number => {
    if (mode === 'verified_submissions') return day.verified_count;
    if (mode === 'git_commits') return day.commit_count;
    return day.combined_count;
  };

  const getProblemsForDay = (day: HeatmapDay): string[] => {
    if (mode === 'verified_submissions') return day.verified_problems;
    if (mode === 'git_commits') return day.commit_problems;
    return day.problems;
  };

  return (
    <section className="card-surface p-5">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-400" />
            <h2 className="text-base font-semibold text-neutral-100">
              52-Week Contribution Heatmap
            </h2>
          </div>
          <p className="text-xs text-neutral-400 mt-0.5">
            {formatShortDate(heatmap.start_date)} — {formatShortDate(heatmap.end_date)} ·{' '}
            <span className="text-neutral-300 font-mono">{activeMetrics.total_events}</span>{' '}
            events across{' '}
            <span className="text-neutral-300 font-mono">{activeMetrics.active_days}</span> active days
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'combined', label: 'Combined Activity' },
              { id: 'verified_submissions', label: 'Verified Submissions' },
              { id: 'git_commits', label: 'Git Commits Only' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                mode === tab.id
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                  : 'bg-[#0D0D0D] text-neutral-400 border-[#262626] hover:text-neutral-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Mode metrics strip */}
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-[#0D0D0D] border border-[#262626] rounded-lg px-3 py-2">
          <div className="text-[11px] text-neutral-500">Active Days</div>
          <div className="text-sm font-mono font-semibold text-neutral-100 mt-0.5">
            {activeMetrics.active_days}
          </div>
        </div>
        <div className="bg-[#0D0D0D] border border-[#262626] rounded-lg px-3 py-2">
          <div className="text-[11px] text-neutral-500">Current Streak</div>
          <div className="text-sm font-mono font-semibold text-neutral-100 mt-0.5">
            {activeMetrics.current_streak} days
          </div>
        </div>
        <div className="bg-[#0D0D0D] border border-[#262626] rounded-lg px-3 py-2">
          <div className="text-[11px] text-neutral-500">Longest Streak</div>
          <div className="text-sm font-mono font-semibold text-emerald-400 mt-0.5">
            {activeMetrics.longest_streak} days
          </div>
        </div>
        <div className="bg-[#0D0D0D] border border-[#262626] rounded-lg px-3 py-2">
          <div className="text-[11px] text-neutral-500">Unknown Dates</div>
          <div className="text-sm font-mono font-semibold text-neutral-300 mt-0.5">
            {heatmap.unknown_date_count} records
          </div>
        </div>
      </div>

      {/* Scrollable Heatmap Grid */}
      <div className="mt-5 overflow-x-auto pb-2">
        <div className="inline-block min-w-full">
          {/* Month headers */}
          <div className="flex items-center mb-1.5 pl-9 text-[11px] text-neutral-500 relative h-4">
            {monthMarkers.map((m) => (
              <span
                key={`${m.label}-${m.colIndex}`}
                className="absolute"
                style={{ left: `${36 + m.colIndex * 15}px` }}
              >
                {m.label}
              </span>
            ))}
          </div>

          <div className="flex gap-2">
            {/* Weekday labels */}
            <div className="flex flex-col justify-between py-[2px] text-[10px] text-neutral-500 w-7 shrink-0">
              {WEEKDAY_LABELS.map((day, idx) => (
                <span key={day} className="h-[12px] leading-[12px]">
                  {idx % 2 === 1 ? day : ''}
                </span>
              ))}
            </div>

            {/* Weeks columns */}
            <div className="flex gap-[3px]">
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-[3px]">
                  {week.map((day) => {
                    const count = getCountForDay(day);
                    return (
                      <button
                        key={day.date}
                        type="button"
                        onMouseEnter={() => setHoveredDay(day)}
                        onFocus={() => setHoveredDay(day)}
                        aria-label={`${day.date}: ${count} activities`}
                        className={`w-[12px] h-[12px] rounded-[2px] border transition-transform hover:scale-125 focus:outline-none focus:ring-1 focus:ring-emerald-400 ${getIntensityClass(
                          count
                        )}`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Legend & Live Hover Tooltip Bar */}
      <div className="mt-3 pt-3 border-t border-[#262626] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
        <div className="text-neutral-300 min-h-[20px]">
          {hoveredDay ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-emerald-400">{formatShortDate(hoveredDay.date)}</span>
              <span className="text-neutral-500">·</span>
              <span className="font-medium">
                {getCountForDay(hoveredDay)} event{getCountForDay(hoveredDay) === 1 ? '' : 's'}
              </span>
              {mode === 'combined' && getCountForDay(hoveredDay) > 0 && (
                <span className="text-neutral-400">
                  ({hoveredDay.verified_count} verified, {hoveredDay.commit_count} git commit)
                </span>
              )}
              {getProblemsForDay(hoveredDay).length > 0 && (
                <span className="text-neutral-400 truncate max-w-md">
                  — {getProblemsForDay(hoveredDay).join(', ')}
                </span>
              )}
            </div>
          ) : (
            <span className="text-neutral-500 flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5" />
              Hover any cell to inspect verified submission vs git commit activity.
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-neutral-400 shrink-0">
          <span>Less</span>
          {[0, 1, 2, 3, 5].map((lvl) => (
            <span
              key={lvl}
              className={`w-[11px] h-[11px] rounded-[2px] border inline-block ${getIntensityClass(lvl)}`}
            />
          ))}
          <span>More</span>
        </div>
      </div>

      <p className="mt-2 text-[11px] text-neutral-500">
        Activity attribution: GeeksforGeeks dates come from embedded submission timestamps (
        <span className="text-neutral-300">Verified Submissions</span>); LeetCode dates come from
        associated Git solution commit timestamps (<span className="text-neutral-300">Git Commits</span>
        ). File mtime is never used.
      </p>
    </section>
  );
}
