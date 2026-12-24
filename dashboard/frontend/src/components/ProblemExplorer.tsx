import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Code,
  ExternalLink,
  Filter,
  GitBranch,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { ProblemRecord } from '../types/dashboard';
import {
  DIFFICULTY_RANK,
  formatShortDate,
  getActivitySourceLabel,
  getDifficultyBadgeClass,
  getGithubSolutionUrl,
} from '../utils/formatters';

interface ProblemExplorerProps {
  problems: ProblemRecord[];
  repoUrl: string;
  defaultBranch: string;
  onInspectProblem: (problem: ProblemRecord) => void;
}

type SortKey = 'latest' | 'oldest' | 'title' | 'difficulty' | 'marks';

export function ProblemExplorer({
  problems,
  repoUrl,
  defaultBranch,
  onInspectProblem,
}: ProblemExplorerProps) {
  const [search, setSearch] = useState('');
  const [platformFilter, setPlatformFilter] = useState('All');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [topicFilter, setTopicFilter] = useState('All');
  const [languageFilter, setLanguageFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState<SortKey>('latest');

  const filterOptions = useMemo(() => {
    const topics = new Set<string>();
    const languages = new Set<string>();
    const statuses = new Set<string>();

    for (const p of problems) {
      p.topics.forEach((t) => topics.add(t));
      (p.languages.length ? p.languages : [p.language]).forEach((l) => languages.add(l));
      statuses.add(p.status);
    }

    return {
      topics: Array.from(topics).sort(),
      languages: Array.from(languages).sort(),
      statuses: Array.from(statuses).sort(),
    };
  }, [problems]);

  const filteredAndSorted = useMemo(() => {
    const query = search.trim().toLowerCase();

    const filtered = problems.filter((p) => {
      if (platformFilter !== 'All' && p.platform !== platformFilter) return false;
      if (difficultyFilter !== 'All' && p.difficulty !== difficultyFilter) return false;
      if (topicFilter !== 'All' && !p.topics.includes(topicFilter)) return false;
      if (
        languageFilter !== 'All' &&
        p.language !== languageFilter &&
        !p.languages.includes(languageFilter)
      ) {
        return false;
      }
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;

      if (query) {
        const hay = [
          p.title,
          p.display_subtitle ?? '',
          p.problem_id,
          p.platform,
          p.slug,
          ...p.topics,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'latest': {
          const da = a.submitted_at ?? a.submission_date ?? '';
          const db = b.submitted_at ?? b.submission_date ?? '';
          return db.localeCompare(da);
        }
        case 'oldest': {
          const da = a.submitted_at ?? a.submission_date ?? '9999-12-31';
          const db = b.submitted_at ?? b.submission_date ?? '9999-12-31';
          return da.localeCompare(db);
        }
        case 'title':
          return a.title.localeCompare(b.title);
        case 'difficulty':
          return DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty];
        case 'marks':
          return (b.marks ?? -1) - (a.marks ?? -1);
      }
    });
  }, [
    problems,
    search,
    platformFilter,
    difficultyFilter,
    topicFilter,
    languageFilter,
    statusFilter,
    sortBy,
  ]);

  const hasActiveFilters =
    search !== '' ||
    platformFilter !== 'All' ||
    difficultyFilter !== 'All' ||
    topicFilter !== 'All' ||
    languageFilter !== 'All' ||
    statusFilter !== 'All';

  const resetFilters = () => {
    setSearch('');
    setPlatformFilter('All');
    setDifficultyFilter('All');
    setTopicFilter('All');
    setLanguageFilter('All');
    setStatusFilter('All');
  };

  return (
    <section className="card-surface p-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-semibold text-neutral-100">Problem Explorer</h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            Showing <span className="font-mono text-neutral-200">{filteredAndSorted.length}</span> of{' '}
            <span className="font-mono text-neutral-200">{problems.length}</span> tracked platform records
          </p>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#0D0D0D] border border-[#262626] text-neutral-300 hover:border-neutral-600 self-start"
          >
            <X className="w-3.5 h-3.5" />
            Clear filters
          </button>
        )}
      </div>

      {/* Search & Controls */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, ID, platform, or topic..."
            aria-label="Search problems"
            className="w-full pl-9 pr-3 py-2 rounded-lg text-xs bg-[#0D0D0D] border border-[#262626] text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-emerald-500/60"
          />
        </div>

        <select
          aria-label="Filter by platform"
          value={platformFilter}
          onChange={(e) => setPlatformFilter(e.target.value)}
          className="px-3 py-2 rounded-lg text-xs bg-[#0D0D0D] border border-[#262626] text-neutral-200 focus:outline-none focus:border-emerald-500/60"
        >
          <option value="All">All Platforms</option>
          <option value="LeetCode">LeetCode</option>
          <option value="GeeksforGeeks">GeeksforGeeks</option>
        </select>

        <select
          aria-label="Filter by difficulty"
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
          className="px-3 py-2 rounded-lg text-xs bg-[#0D0D0D] border border-[#262626] text-neutral-200 focus:outline-none focus:border-emerald-500/60"
        >
          <option value="All">All Difficulties</option>
          <option value="Easy">Easy</option>
          <option value="Medium">Medium</option>
          <option value="Hard">Hard</option>
          <option value="Unknown">Unknown</option>
        </select>

        <select
          aria-label="Filter by topic"
          value={topicFilter}
          onChange={(e) => setTopicFilter(e.target.value)}
          className="px-3 py-2 rounded-lg text-xs bg-[#0D0D0D] border border-[#262626] text-neutral-200 focus:outline-none focus:border-emerald-500/60"
        >
          <option value="All">All Topics</option>
          {filterOptions.topics.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        <div className="flex gap-2">
          <select
            aria-label="Filter by language"
            value={languageFilter}
            onChange={(e) => setLanguageFilter(e.target.value)}
            className="w-1/2 px-2.5 py-2 rounded-lg text-xs bg-[#0D0D0D] border border-[#262626] text-neutral-200 focus:outline-none focus:border-emerald-500/60"
          >
            <option value="All">Language</option>
            {filterOptions.languages.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-1/2 px-2.5 py-2 rounded-lg text-xs bg-[#0D0D0D] border border-[#262626] text-neutral-200 focus:outline-none focus:border-emerald-500/60"
          >
            <option value="All">Status</option>
            {filterOptions.statuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Sort Row */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 text-neutral-400">
          <Filter className="w-3.5 h-3.5" />
          <span>Click any row or code icon to inspect metadata &amp; solution preview.</span>
        </div>
        <div className="flex items-center gap-2">
          <ArrowUpDown className="w-3.5 h-3.5 text-neutral-500" />
          <span className="text-neutral-400">Sort by:</span>
          <select
            aria-label="Sort problems"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="px-2.5 py-1 rounded-md text-xs bg-[#0D0D0D] border border-[#262626] text-neutral-200 focus:outline-none focus:border-emerald-500/60"
          >
            <option value="latest">Latest activity</option>
            <option value="oldest">Oldest activity</option>
            <option value="title">Problem name</option>
            <option value="difficulty">Difficulty</option>
            <option value="marks">Marks</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="mt-4 overflow-x-auto border border-[#262626] rounded-xl">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-[#0D0D0D] border-b border-[#262626] text-neutral-400 uppercase tracking-wider text-[11px]">
              <th className="py-3 px-3.5 font-medium">Problem</th>
              <th className="py-3 px-3 font-medium">Platform</th>
              <th className="py-3 px-3 font-medium">Difficulty</th>
              <th className="py-3 px-3 font-medium">Topics</th>
              <th className="py-3 px-3 font-medium">Language</th>
              <th className="py-3 px-3 font-medium">Status</th>
              <th className="py-3 px-3 font-medium">Activity Date</th>
              <th className="py-3 px-3 font-medium text-right">Marks</th>
              <th className="py-3 px-3.5 font-medium text-right">Links</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#262626]">
            {filteredAndSorted.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-10 text-center text-neutral-400">
                  No problems match the current search or filter criteria.
                </td>
              </tr>
            ) : (
              filteredAndSorted.map((problem) => {
                const ghUrl = getGithubSolutionUrl(repoUrl, defaultBranch, problem);
                return (
                  <tr
                    key={problem.id}
                    onClick={() => onInspectProblem(problem)}
                    className="hover:bg-[#1F1F1F]/70 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-3.5 max-w-[260px]">
                      <div className="font-medium text-neutral-100 flex items-center gap-1.5 flex-wrap">
                        {problem.platform === 'LeetCode' && /^\d+$/.test(problem.problem_id) && (
                          <span className="font-mono text-neutral-500">#{problem.problem_id}</span>
                        )}
                        <span>{problem.title}</span>
                        {problem.is_cross_platform_duplicate && (
                          <span
                            title="Solved on both LeetCode and GeeksforGeeks"
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 text-[10px]"
                          >
                            <Sparkles className="w-2.5 h-2.5" />
                            2 Platforms
                          </span>
                        )}
                      </div>
                      {problem.display_subtitle && (
                        <div className="text-[11px] text-neutral-400 mt-0.5">
                          Slug: {problem.display_subtitle}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                          problem.platform === 'LeetCode'
                            ? 'bg-amber-500/10 text-amber-300 border-amber-500/25'
                            : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                        }`}
                      >
                        {problem.platform}
                      </span>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border ${getDifficultyBadgeClass(
                          problem.difficulty
                        )}`}
                      >
                        {problem.difficulty}
                      </span>
                    </td>

                    <td className="py-3 px-3 max-w-[200px]">
                      <div className="flex flex-wrap gap-1">
                        {problem.topics.length > 0 ? (
                          problem.topics.slice(0, 3).map((t) => (
                            <span
                              key={t}
                              className="px-1.5 py-0.5 rounded bg-[#0D0D0D] border border-[#262626] text-neutral-300 text-[10px]"
                            >
                              {t}
                            </span>
                          ))
                        ) : (
                          <span className="text-neutral-500">—</span>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-3 font-mono text-neutral-300 whitespace-nowrap">
                      {problem.language}
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium ${
                          problem.status === 'Accepted'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : problem.status === 'Solved'
                            ? 'bg-sky-500/15 text-sky-300'
                            : 'bg-red-500/15 text-red-300'
                        }`}
                      >
                        {problem.status}
                        {problem.accepted_solutions_count > 1 &&
                          ` (${problem.accepted_solutions_count})`}
                      </span>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="font-mono text-neutral-200">
                        {formatShortDate(problem.submission_date)}
                      </div>
                      <div className="text-[10px] text-neutral-500">
                        {getActivitySourceLabel(problem.activity_date_source)}
                      </div>
                    </td>

                    <td className="py-3 px-3 text-right font-mono text-neutral-200 whitespace-nowrap">
                      {problem.marks !== null ? problem.marks : '—'}
                    </td>

                    <td
                      className="py-3 px-3.5 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onInspectProblem(problem)}
                          title="Inspect solution & metadata"
                          className="p-1.5 rounded-md bg-[#0D0D0D] border border-[#262626] text-neutral-300 hover:text-emerald-400 hover:border-emerald-500/40 transition-colors"
                        >
                          <Code className="w-3.5 h-3.5" />
                        </button>
                        {problem.question_url && (
                          <a
                            href={problem.question_url}
                            target="_blank"
                            rel="noreferrer"
                            title="Open problem statement"
                            className="p-1.5 rounded-md bg-[#0D0D0D] border border-[#262626] text-neutral-300 hover:text-amber-400 hover:border-amber-500/40 transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <a
                          href={ghUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="View solution on GitHub"
                          className="p-1.5 rounded-md bg-[#0D0D0D] border border-[#262626] text-neutral-300 hover:text-emerald-400 hover:border-emerald-500/40 transition-colors"
                        >
                          <GitBranch className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
