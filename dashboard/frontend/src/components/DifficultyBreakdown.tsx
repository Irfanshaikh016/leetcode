import { Info } from 'lucide-react';
import type { Difficulty, DifficultyBucket } from '../types/dashboard';

interface DifficultyBreakdownProps {
  distribution: DifficultyBucket[];
  totalSolved: number;
}

const BAR_COLORS: Record<Difficulty, string> = {
  Easy: 'bg-emerald-500',
  Medium: 'bg-amber-500',
  Hard: 'bg-red-500',
  Unknown: 'bg-neutral-500',
};

const TEXT_COLORS: Record<Difficulty, string> = {
  Easy: 'text-emerald-400',
  Medium: 'text-amber-400',
  Hard: 'text-red-400',
  Unknown: 'text-neutral-400',
};

export function DifficultyBreakdown({ distribution, totalSolved }: DifficultyBreakdownProps) {
  return (
    <section className="card-surface p-5 h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-neutral-100">Difficulty Distribution</h2>
            <p className="text-xs text-neutral-400 mt-0.5">
              Share across {totalSolved} tracked solved problems
            </p>
          </div>
          <span
            className="inline-flex items-center gap-1 text-[11px] text-neutral-400 bg-[#0D0D0D] border border-[#262626] px-2.5 py-1 rounded-md"
            title="Platform-wide problem totals are not fabricated when unavailable offline."
          >
            <Info className="w-3 h-3 text-neutral-500" />
            Verified metadata only
          </span>
        </div>

        <div className="mt-5 space-y-4">
          {distribution.map((bucket) => {
            const totalLabel =
              bucket.platform_total !== null
                ? `${bucket.solved} / ${bucket.platform_total}`
                : `${bucket.solved} solved · Total N/A`;

            return (
              <div key={bucket.difficulty} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className={`font-semibold ${TEXT_COLORS[bucket.difficulty]}`}>
                      {bucket.difficulty}
                    </span>
                    <span className="text-neutral-500 font-mono">
                      (LC: {bucket.leetcode_solved} · GFG: {bucket.gfg_solved})
                    </span>
                  </div>
                  <div className="flex items-center gap-3 font-mono">
                    <span className="text-neutral-300">{totalLabel}</span>
                    <span className="text-neutral-400 w-12 text-right">
                      {bucket.share_percentage.toFixed(1)}%
                    </span>
                  </div>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#0D0D0D] border border-[#262626] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${BAR_COLORS[bucket.difficulty]}`}
                    style={{ width: `${Math.min(100, bucket.share_percentage)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <p className="mt-5 pt-3 border-t border-[#262626] text-[11px] text-neutral-500">
        Note: GeeksforGeeks exports in this repo omit difficulty tags, so those records appear under{' '}
        <span className="text-neutral-300">Unknown</span> rather than being guessed.
      </p>
    </section>
  );
}
