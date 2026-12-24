export type Platform = 'LeetCode' | 'GeeksforGeeks';
export type Difficulty = 'Easy' | 'Medium' | 'Hard' | 'Unknown';
export type ActivityDateSource = 'verified_submission' | 'git_commit' | 'unknown';
export type TopicsSource = 'explicit' | 'detected' | 'none';

export interface CrossPlatformMatch {
  concept_key: string;
  title: string;
  platforms: Platform[];
  record_ids: string[];
}

export interface SubmissionRecord {
  index: number;
  language: string;
  submitted_at: string | null;
  date: string | null;
  status: string;
  marks: number | null;
  source: string;
  commit_hash?: string;
  runtime?: string | null;
  runtime_percentile?: string | null;
  memory?: string | null;
  memory_percentile?: string | null;
  code_length?: number;
}

export interface ProblemRecord {
  id: string;
  platform: Platform;
  problem_id: string;
  slug: string;
  title: string;
  display_subtitle: string | null;
  concept_key: string;
  raw_difficulty?: string | null;
  difficulty_source?: string | null;
  difficulty: Difficulty;
  language: string;
  languages: string[];
  status: string;
  submission_date: string | null;
  submitted_at: string | null;
  activity_date_source: ActivityDateSource;
  question_url: string | null;
  solution_path: string;
  solution_files: string[];
  readme_path: string | null;
  topics: string[];
  topics_source: TopicsSource;
  marks: number | null;
  accepted_solutions_count: number;
  total_submissions: number;
  time_complexity: string | null;
  space_complexity: string | null;
  runtime: string | null;
  runtime_percentile: string | null;
  memory: string | null;
  memory_percentile: string | null;
  submissions: SubmissionRecord[];
  code_preview: string | null;
  metadata_warnings: string[];
  shared_platforms: Platform[];
  is_cross_platform_duplicate: boolean;
}

export interface DifficultyBucket {
  raw_difficulty?: string | null;
  difficulty_source?: string | null;
  difficulty: Difficulty;
  solved: number;
  platform_total: number | null;
  share_percentage: number;
  leetcode_solved: number;
  gfg_solved: number;
}

export interface HeatmapDay {
  date: string;
  weekday: number;
  combined_count: number;
  verified_count: number;
  commit_count: number;
  problems: string[];
  verified_problems: string[];
  commit_problems: string[];
}

export interface HeatmapStreakMetrics {
  active_days: number;
  total_events: number;
  current_streak: number;
  longest_streak: number;
}

export interface HeatmapData {
  start_date: string;
  end_date: string;
  total_days_in_grid: number;
  days: HeatmapDay[];
  unknown_date_count: number;
  unknown_date_ids: string[];
  metrics: {
    combined: HeatmapStreakMetrics;
    verified_submissions: HeatmapStreakMetrics;
    git_commits: HeatmapStreakMetrics;
  };
}

export interface NameCount {
  name: string;
  count: number;
}

export interface TrendPoint {
  period: string;
  LeetCode: number;
  GeeksforGeeks: number;
  total: number;
}

export interface AnalyticsData {
  leetcode: {
    total_solved: number;
    difficulty: Record<Difficulty, number>;
    languages: NameCount[];
    topics: NameCount[];
    recent_problems: Array<{
      id: string;
      problem_id: string;
      title: string;
      raw_difficulty?: string | null;
  difficulty_source?: string | null;
  difficulty: Difficulty;
      language: string;
      submission_date: string | null;
      activity_date_source: ActivityDateSource;
      runtime: string | null;
      memory: string | null;
    }>;
    total_commits_tracked: number;
  };
  geeksforgeeks: {
    total_solved: number;
    accepted_solutions: number;
    marks_earned: number;
    multiple_accepted_problems: Array<{
      title: string;
      accepted_solutions: number;
      marks: number | null;
    }>;
    languages: NameCount[];
    time_complexities: NameCount[];
    space_complexities: NameCount[];
    submission_dates: string[];
    recent_problems: Array<{
      id: string;
      title: string;
      display_subtitle: string | null;
      marks: number | null;
      accepted_solutions_count: number;
      submission_date: string | null;
      time_complexity: string | null;
      space_complexity: string | null;
    }>;
  };
  combined: {
    platform_comparison: Array<{ platform: string; solved: number }>;
    monthly_trends: TrendPoint[];
    weekly_trends: TrendPoint[];
    difficulty_comparison: Array<{
      raw_difficulty?: string | null;
  difficulty_source?: string | null;
  difficulty: Difficulty;
      LeetCode: number;
      GeeksforGeeks: number;
      total: number;
    }>;
    topic_progress: Array<{
      topic: string;
      LeetCode: number;
      GeeksforGeeks: number;
      total: number;
    }>;
    language_progress: Array<{
      language: string;
      LeetCode: number;
      GeeksforGeeks: number;
      total: number;
    }>;
  };
}

export interface DatasetMetadata {
  generated_at: string;
  github_username: string;
  display_name: string;
  github_profile_url: string;
  repository_url: string;
  repository_name: string;
  default_branch: string;
  schema_version: string;
  duplicates_merged: number;
  incomplete_records_count: number;
  validation_warnings?: string[];
}

export interface DatasetSummary {
  total_platform_solved: number;
  total_unique_concepts: number;
  leetcode_solved: number;
  gfg_solved: number;
  current_streak: number;
  longest_streak: number;
  total_active_days: number;
  total_submissions_tracked: number;
  gfg_marks_earned: number;
  gfg_profile_solved?: number | null;
  gfg_coding_score?: number | null;
  cross_platform_matches: CrossPlatformMatch[];
}

export interface GfgProfileProblem {
  gfg_id: string;
  slug: string;
  title: string;
  raw_difficulty: 'School' | 'Basic' | 'Easy' | 'Medium' | 'Hard';
  difficulty: Difficulty;
  language: string;
  submitted_at: string | null;
  date: string | null;
  question_url: string | null;
  in_repository: boolean;
  repo_solution_path: string | null;
}

export interface GfgProfileData {
  handle: string;
  name: string;
  profile_url: string;
  profile_image_url?: string | null;
  created_date?: string | null;
  coding_score: number;
  monthly_score: number;
  total_problems_solved: number;
  institute_name?: string | null;
  institute_rank: string;
  articles_published: number;
  potd_current_streak: number;
  potd_longest_streak: number;
  potd_solved: number;
  difficulty_counts: Record<'School' | 'Basic' | 'Easy' | 'Medium' | 'Hard', number>;
  heatmap_year: number;
  year_submissions_count: number;
  daily_submissions: Record<string, number>;
  solved_problems: GfgProfileProblem[];
  fetched_at: string;
  source_status: 'live' | 'cached' | 'unavailable';
}

export interface DsaDataset {
  metadata: DatasetMetadata;
  summary: DatasetSummary;
  difficulty_distribution: DifficultyBucket[];
  heatmap: HeatmapData;
  analytics: AnalyticsData;
  gfg_profile?: GfgProfileData | null;
  problems: ProblemRecord[];
}
