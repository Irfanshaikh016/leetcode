import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Database, LayoutDashboard, RefreshCw, Trophy } from 'lucide-react';
import { CodePreviewModal } from './components/CodePreviewModal';
import { ContributionHeatmap } from './components/ContributionHeatmap';
import { DifficultyBreakdown } from './components/DifficultyBreakdown';
import { GfgProfileSection } from './components/GfgProfileSection';
import { Header } from './components/Header';
import { PlatformAnalytics } from './components/PlatformAnalytics';
import { ProblemExplorer } from './components/ProblemExplorer';
import { StatsGrid } from './components/StatsGrid';
import type { DsaDataset, ProblemRecord } from './types/dashboard';
import { fetchDsaDataset } from './utils/dataLoader';

type DashboardView = 'unified' | 'gfg_profile';

export function App() {
  const [dataset, setDataset] = useState<DsaDataset | null>(null);
  const [lastFetch, setLastFetch] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedProblem, setSelectedProblem] = useState<ProblemRecord | null>(null);
  const [view, setView] = useState<DashboardView>('unified');

  const loadData = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const { dataset: loaded, fetchedAt } = await fetchDsaDataset(forceRefresh);
      setDataset(loaded);
      setLastFetch(fetchedAt);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load DSA dataset');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  if (loading && !dataset) {
    return (
      <div className="min-h-screen bg-[#0D0D0D] flex flex-col items-center justify-center p-6 text-neutral-300">
        <RefreshCw className="w-7 h-7 text-emerald-400 animate-spin mb-3" />
        <p className="text-sm font-medium">Loading DSA repository analytics...</p>
      </div>
    );
  }

  if (error && !dataset) {
    return (
      <div className="min-h-screen bg-[#0D0D0D] flex items-center justify-center p-6">
        <div className="card-surface p-6 max-w-md w-full text-center space-y-4">
          <AlertCircle className="w-8 h-8 text-red-400 mx-auto" />
          <div>
            <h1 className="text-base font-semibold text-neutral-100">Dataset Load Failed</h1>
            <p className="text-xs text-neutral-400 mt-1">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => void loadData(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!dataset || dataset.problems.length === 0) {
    return (
      <div className="min-h-screen bg-[#0D0D0D] flex items-center justify-center p-6">
        <div className="card-surface p-6 max-w-md w-full text-center space-y-3">
          <Database className="w-8 h-8 text-neutral-500 mx-auto" />
          <h1 className="text-base font-semibold text-neutral-100">No Problems Found</h1>
          <p className="text-xs text-neutral-400">
            Run <code className="font-mono text-neutral-200">python dashboard/scripts/scanner.py</code>{' '}
            and push updates to populate the dataset.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-neutral-100">
      <Header
        metadata={dataset.metadata}
        lastClientFetch={lastFetch}
        isRefreshing={refreshing}
        onRefresh={() => void loadData(true)}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {dataset.gfg_profile && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-1">
            <div className="inline-flex p-1 rounded-xl bg-[#171717] border border-[#262626] self-start">
              <button
                type="button"
                onClick={() => setView('unified')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors ${
                  view === 'unified'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'text-neutral-400 hover:text-neutral-200 border border-transparent'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                Unified DSA Overview
              </button>
              <button
                type="button"
                onClick={() => setView('gfg_profile')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors ${
                  view === 'gfg_profile'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'text-neutral-400 hover:text-neutral-200 border border-transparent'
                }`}
              >
                <Trophy className="w-3.5 h-3.5 text-amber-400" />
                GFG Profile ({dataset.gfg_profile.handle})
              </button>
            </div>

            <div className="text-xs text-neutral-400 bg-[#171717] border border-[#262626] rounded-lg px-3 py-2 flex items-center gap-2 self-start sm:self-auto">
              <span className="text-emerald-400 font-medium">GFG Live Sync:</span>
              <span className="font-mono text-neutral-200">
                Score {dataset.gfg_profile.coding_score} · {dataset.gfg_profile.total_problems_solved} solved
              </span>
            </div>
          </div>
        )}

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-xs text-red-300 flex items-center justify-between">
            <span>Refresh failed: {error}</span>
            <button
              type="button"
              onClick={() => void loadData(true)}
              className="underline hover:text-red-200"
            >
              Try again
            </button>
          </div>
        )}

        {view === 'gfg_profile' && dataset.gfg_profile ? (
          <GfgProfileSection
            profile={dataset.gfg_profile}
            repoUrl={dataset.metadata.repository_url}
            defaultBranch={dataset.metadata.default_branch}
          />
        ) : (
          <>
            <StatsGrid summary={dataset.summary} />

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
              <div className="xl:col-span-1">
                <DifficultyBreakdown
                  distribution={dataset.difficulty_distribution}
                  totalSolved={dataset.summary.total_platform_solved}
                />
              </div>
              <div className="xl:col-span-2">
                <ContributionHeatmap heatmap={dataset.heatmap} />
              </div>
            </div>

            <PlatformAnalytics analytics={dataset.analytics} />

            <ProblemExplorer
              problems={dataset.problems}
              repoUrl={dataset.metadata.repository_url}
              defaultBranch={dataset.metadata.default_branch}
              onInspectProblem={setSelectedProblem}
            />
          </>
        )}

        <footer className="pt-2 pb-6 text-center text-xs text-neutral-500">
          Generated from{' '}
          <a
            href={dataset.metadata.repository_url}
            target="_blank"
            rel="noreferrer"
            className="text-neutral-300 hover:text-emerald-400 underline underline-offset-4"
          >
            {dataset.metadata.github_username}/{dataset.metadata.repository_name}
          </a>{' '}
          · Updates automatically on push to <code className="font-mono">main</code> via GitHub Actions.
        </footer>
      </main>

      <CodePreviewModal
        problem={selectedProblem}
        repoUrl={dataset.metadata.repository_url}
        defaultBranch={dataset.metadata.default_branch}
        onClose={() => setSelectedProblem(null)}
      />
    </div>
  );
}

export default App;
