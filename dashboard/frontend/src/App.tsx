import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Code2,
  Database,
  GitBranch,
  LayoutDashboard,
  RefreshCw,
  Trophy,
} from 'lucide-react';
import { ContributionHeatmap } from './components/ContributionHeatmap';
import { DifficultyBreakdown } from './components/DifficultyBreakdown';
import { Header } from './components/Header';
import { ProblemExplorer } from './components/ProblemExplorer';
import { SourceSyncStrip } from './components/SourceSyncStrip';
import { StatsGrid } from './components/StatsGrid';
import type { DsaDataset, ProblemRecord } from './types/dashboard';
import { fetchDsaDataset, fetchSyncMeta, getCachedDataset } from './utils/dataLoader';

const CodePreviewModal = lazy(() =>
  import('./components/CodePreviewModal').then((m) => ({ default: m.CodePreviewModal }))
);
const GfgProfileSection = lazy(() =>
  import('./components/GfgProfileSection').then((m) => ({ default: m.GfgProfileSection }))
);
const GitHubRepoSection = lazy(() =>
  import('./components/GitHubRepoSection').then((m) => ({ default: m.GitHubRepoSection }))
);
const LeetCodeProfileSection = lazy(() =>
  import('./components/LeetCodeProfileSection').then((m) => ({
    default: m.LeetCodeProfileSection,
  }))
);
const PlatformAnalytics = lazy(() =>
  import('./components/PlatformAnalytics').then((m) => ({ default: m.PlatformAnalytics }))
);

function SectionFallback() {
  return (
    <div className="card-surface p-6 text-center text-xs text-neutral-400">
      Loading dashboard section...
    </div>
  );
}

type DashboardView = 'unified' | 'github' | 'leetcode' | 'gfg';

const SYNC_POLL_INTERVAL_MS = 60_000;
const DEFAULT_LC_URL = 'https://leetcode.com/u/Irfan_Shaikh16/';
const DEFAULT_GFG_URL = 'https://www.geeksforgeeks.org/profile/irfanshaikh016?tab=activity';

export function App() {
  const cachedInitial = getCachedDataset();
  const [dataset, setDataset] = useState<DsaDataset | null>(cachedInitial?.dataset ?? null);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(
    cachedInitial?.fetchedAt ?? null
  );
  const [loading, setLoading] = useState(!cachedInitial);
  const [error, setError] = useState<string | null>(null);
  const [selectedProblem, setSelectedProblem] = useState<ProblemRecord | null>(null);
  const [view, setView] = useState<DashboardView>('unified');

  const currentHashRef = useRef<string | null>(cachedInitial?.syncMeta?.dataset_hash ?? null);
  const currentGenAtRef = useRef<string | null>(cachedInitial?.dataset?.metadata?.generated_at ?? null);

  const loadFullDataset = useCallback(async (bustCache = false) => {
    try {
      const result = await fetchDsaDataset(bustCache);
      setDataset(result.dataset);
      setLastCheckedAt(result.fetchedAt);
      currentHashRef.current = result.syncMeta?.dataset_hash ?? currentHashRef.current;
      currentGenAtRef.current = result.dataset.metadata.generated_at;
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load DSA dataset');
    } finally {
      setLoading(false);
    }
  }, []);

  const checkForUpdates = useCallback(async () => {
    try {
      const { changed, meta } = await fetchSyncMeta();
      setLastCheckedAt(new Date().toISOString());
      if (!changed || !meta) {
        return;
      }
      const hashChanged =
        Boolean(meta.dataset_hash) && meta.dataset_hash !== currentHashRef.current;
      const genChanged = meta.generated_at !== currentGenAtRef.current;
      if (hashChanged || genChanged) {
        await loadFullDataset(true);
      }
    } catch {
      // Keep current valid dataset if transient polling check fails
    }
  }, [loadFullDataset]);

  useEffect(() => {
    void loadFullDataset(false);
  }, [loadFullDataset]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void checkForUpdates();
    }, SYNC_POLL_INTERVAL_MS);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void checkForUpdates();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [checkForUpdates]);

  if (loading && !dataset) {
    return (
      <div className="min-h-screen bg-[#0D0D0D] flex flex-col items-center justify-center p-6 text-neutral-300">
        <RefreshCw className="w-7 h-7 text-emerald-400 animate-spin mb-3" />
        <p className="text-sm font-medium">Loading Unified DSA Progress Dashboard...</p>
      </div>
    );
  }

  if (error && !dataset) {
    return (
      <div className="min-h-screen bg-[#0D0D0D] flex items-center justify-center p-6">
        <div className="card-surface p-6 max-w-md w-full text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-red-400 mx-auto" />
          <div>
            <h1 className="text-base font-semibold text-neutral-100">Dataset Load Failed</h1>
            <p className="text-xs text-neutral-400 mt-1">{error}</p>
            <p className="text-[11px] text-neutral-500 mt-2">
              Automatic synchronization will retry shortly.
            </p>
          </div>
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
            Waiting for automated repository scan data in{' '}
            <code className="font-mono text-neutral-200">dsa-data.json</code>.
          </p>
        </div>
      </div>
    );
  }

  const leetcodeUrl = dataset.leetcode_profile?.profile_url ?? DEFAULT_LC_URL;
  const gfgUrl = dataset.gfg_profile?.profile_url ?? DEFAULT_GFG_URL;

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-neutral-100">
      <Header
        metadata={dataset.metadata}
        synchronization={dataset.synchronization}
        lastCheckedAt={lastCheckedAt}
        leetcodeUrl={leetcodeUrl}
        gfgUrl={gfgUrl}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Platform & Overview Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="Dashboard Sections"
            className="inline-flex flex-wrap p-1 rounded-xl bg-[#171717] border border-[#262626] gap-1"
          >
            <button
              type="button"
              onClick={() => setView('unified')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                view === 'unified'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'text-neutral-400 hover:text-neutral-200 border border-transparent'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              Unified Overview
            </button>

            <button
              type="button"
              onClick={() => setView('github')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                view === 'github'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'text-neutral-400 hover:text-neutral-200 border border-transparent'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5 text-emerald-400" />
              GitHub Repository ({dataset.summary.total_platform_solved})
            </button>

            <button
              type="button"
              onClick={() => setView('leetcode')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                view === 'leetcode'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'text-neutral-400 hover:text-neutral-200 border border-transparent'
              }`}
            >
              <Code2 className="w-3.5 h-3.5 text-amber-400" />
              LeetCode ({dataset.leetcode_profile?.username ?? 'Irfan_Shaikh16'})
            </button>

            <button
              type="button"
              onClick={() => setView('gfg')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                view === 'gfg'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'text-neutral-400 hover:text-neutral-200 border border-transparent'
              }`}
            >
              <Trophy className="w-3.5 h-3.5 text-emerald-400" />
              GFG Profile ({dataset.gfg_profile?.handle ?? 'irfanshaikh016'})
            </button>
          </nav>
        </div>

        <SourceSyncStrip synchronization={dataset.synchronization} />

        {error && (
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3 text-xs text-amber-300">
            Showing last synchronized dataset. Background sync note: {error}
          </div>
        )}

        {view === 'github' ? (
          <Suspense fallback={<SectionFallback />}>
            <GitHubRepoSection dataset={dataset} onInspectProblem={setSelectedProblem} />
          </Suspense>
        ) : view === 'leetcode' && dataset.leetcode_profile ? (
          <Suspense fallback={<SectionFallback />}>
            <LeetCodeProfileSection
              profile={dataset.leetcode_profile}
              repoUrl={dataset.metadata.repository_url}
              defaultBranch={dataset.metadata.default_branch}
            />
          </Suspense>
        ) : view === 'leetcode' ? (
          <div className="card-surface p-6 text-center text-xs text-neutral-400">
            LeetCode profile data is currently unavailable. Cached or live data will appear after the next successful synchronization.
          </div>
        ) : view === 'gfg' && dataset.gfg_profile ? (
          <Suspense fallback={<SectionFallback />}>
            <GfgProfileSection
              profile={dataset.gfg_profile}
              repoUrl={dataset.metadata.repository_url}
              defaultBranch={dataset.metadata.default_branch}
            />
          </Suspense>
        ) : view === 'gfg' ? (
          <div className="card-surface p-6 text-center text-xs text-neutral-400">
            GeeksforGeeks profile data is currently unavailable. Cached or live data will appear after the next successful synchronization.
          </div>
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

            <Suspense fallback={<SectionFallback />}>
              <PlatformAnalytics analytics={dataset.analytics} />
            </Suspense>

            <ProblemExplorer
              problems={dataset.problems}
              repoUrl={dataset.metadata.repository_url}
              defaultBranch={dataset.metadata.default_branch}
              onInspectProblem={setSelectedProblem}
            />
          </>
        )}

        <footer className="pt-2 pb-6 text-center text-xs text-neutral-500">
          Synced from{' '}
          <a
            href={dataset.metadata.repository_url}
            target="_blank"
            rel="noreferrer"
            className="text-neutral-300 hover:text-emerald-400 underline underline-offset-4"
          >
            {dataset.metadata.github_username}/{dataset.metadata.repository_name}
          </a>{' '}
          · Automatic push &amp; scheduled profile synchronization via GitHub Actions.
        </footer>
      </main>

      {selectedProblem && (
        <Suspense fallback={null}>
          <CodePreviewModal
            problem={selectedProblem}
            repoUrl={dataset.metadata.repository_url}
            defaultBranch={dataset.metadata.default_branch}
            onClose={() => setSelectedProblem(null)}
          />
        </Suspense>
      )}
    </div>
  );
}

export default App;
