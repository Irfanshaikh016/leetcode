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
  cross_platform_matches: CrossPlatformMatch[];
}

export interface DsaDataset {
  metadata: DatasetMetadata;
  summary: DatasetSummary;
  difficulty_distribution: DifficultyBucket[];
  heatmap: HeatmapData;
  analytics: AnalyticsData;
  problems: ProblemRecord[];
}
