export interface ParsedGoal {
  raw_prompt: string;
  target_audience: string;
  inferred_topics: string[];
  target_niches: string[];
  avoid_topics: string[];
  budget_inr: number;
  primary_kpi: "views" | "engagement" | "balanced";
  parser_mode: "llm" | "deterministic";
}

export interface PlanGenerateRequest {
  prompt: string;
  cutoff_date?: string | null;
  max_creators?: number;
  max_posts_per_creator?: number;
  avoid_topics?: string[] | null;
}

export interface CreatorPrediction {
  p10: number;
  p50: number;
  p90: number;
  engagement_rate_p10: number;
  engagement_rate_p50: number;
  engagement_rate_p90: number;
  usual_views: number;
  lift_vs_usual: number;
  sample_size: number;
  confidence_note: string;
}

export interface CreatorAuditSummary {
  trust_status: "verified" | "caution" | "suspicious";
  anomaly_flags: string[];
  brand_fit_score: number;
  fit_reason: string;
}

export interface TrendSignal {
  topic_label: string;
  trajectory: string;
  growth_rate_pct: number;
  trend_confidence: number;
  relevance_score: number;
}

export interface CreatorAllocation {
  creator_id: string;
  platform: string;
  niche: string;
  follower_tier: string;
  follower_count: number;
  posts_count: number;
  unit_price_inr: number;
  total_cost_inr: number;
  deliverable: string;
  is_simulated: boolean;
  pricing_label: string;
  predicted_views_p10: number;
  predicted_views_p50: number;
  predicted_views_p90: number;
  expected_engagements_p10: number;
  expected_engagements_p50: number;
  expected_engagements_p90: number;
  predicted_per_post: CreatorPrediction;
  audit: CreatorAuditSummary;
  trend_signal: TrendSignal | NoneOrNull<TrendSignal>;
  roi_views_per_1k_inr: number;
  conflict_detected: boolean;
  conflict_resolution_note: string | null;
  why_backed: string;
  what_was_given_up: string;
  what_could_prove_wrong: string;
}

type NoneOrNull<T> = T | null;

export interface ExcludedCreator {
  creator_id: string;
  platform: string;
  niche: string;
  trust_status: string;
  brand_fit_score: number;
  predicted_views_p50: number;
  unit_price_inr: number;
  is_simulated: boolean;
  exclusion_reason: string;
  conflict_resolution_note: string | null;
}

export interface ConflictRecord {
  creator_id: string;
  conflict_type: string;
  signals: Record<string, unknown>;
  resolution: string;
  conflict_resolution_note: string;
}

export interface PlanTotals {
  budget_inr: number;
  budget_spent_inr: number;
  budget_remaining_inr: number;
  total_posts: number;
  num_creators: number;
  is_simulated_pricing: boolean;
  pricing_disclaimer: string;
  expected_views_p10: number;
  expected_views_p50: number;
  expected_views_p90: number;
  expected_engagements_p10: number;
  expected_engagements_p50: number;
  expected_engagements_p90: number;
  blended_cpm_p50_inr: number;
}

export interface PlanExplainability {
  why_backed: string;
  what_was_given_up: string;
  what_could_prove_wrong: string;
}

export interface CampaignPlanResponse {
  plan_id: string;
  parsed_goal: ParsedGoal;
  selected_creators: CreatorAllocation[];
  excluded_or_skipped: ExcludedCreator[];
  conflicts_resolved: ConflictRecord[];
  trend_summary: Record<string, unknown>;
  totals: PlanTotals;
  explainability: PlanExplainability;
}

export interface PlanRefineRequest {
  previous_plan: CampaignPlanResponse;
  pushback: string;
  cutoff_date?: string | null;
}

export interface PlanDiff {
  budget_before_inr: number;
  budget_after_inr: number;
  spent_before_inr: number;
  spent_after_inr: number;
  expected_views_p50_before: number;
  expected_views_p50_after: number;
  expected_views_p50_delta: number;
  added_creators: string[];
  removed_creators: string[];
  modified_posts: Array<Record<string, unknown>>;
}

export type PushbackType =
  | "budget_change"
  | "why_not_creator"
  | "swap_creator"
  | "avoid_topic_or_safety"
  | "general_refinement";

export interface PlanRefineResponse {
  pushback_type: PushbackType;
  explanation: string;
  diff: PlanDiff;
  updated_plan: CampaignPlanResponse;
}

export interface MetricSummary {
  mae: number;
  rmse: number;
  mape_pct: number;
}

export interface TierComparison {
  count: number;
  model_mae: number;
  recent_5_avg_mae: number;
  model_beats_recent_5_avg: boolean;
}

export interface ValidationSummaryResponse {
  model_type: string;
  quantiles: Record<string, number>;
  features_count: number;
  strict_pre_publish_only: boolean;
  check_1_time_split_accuracy: {
    n_train_posts: number;
    n_train_fit_posts: number;
    n_test_posts: number;
    views: MetricSummary;
    engagement_rate: MetricSummary;
  };
  check_2_baseline_comparison: {
    views: {
      quantile_model_p50: MetricSummary;
      recent_5_post_avg: MetricSummary;
      deterministic_heuristic: MetricSummary;
      beats_recent_5_avg_mae: boolean;
      beats_recent_5_avg_mape: boolean;
      beats_heuristic_mae: boolean;
      beats_heuristic_mape: boolean;
    };
    engagement_rate: {
      quantile_model_p50: MetricSummary;
      recent_5_post_avg: MetricSummary;
      deterministic_heuristic: MetricSummary;
      beats_recent_5_avg_mae: boolean;
      beats_heuristic_mae: boolean;
    };
    by_follower_tier: Record<string, TierComparison>;
    honest_assessment: string;
  };
  check_3_confidence_calibration: {
    target_coverage_pct: number;
    views_coverage_pct: number;
    views_below_p10_pct: number;
    views_above_p90_pct: number;
    views_median_interval_width: number;
    engagement_rate_coverage_pct: number;
  };
  check_4_plan_backtest: {
    budget_inr: number;
    brief_reference: string;
    model_picks: {
      num_creators: number;
      creator_ids: string[];
      budget_spent_inr: number;
      predicted_views_total: number;
      real_test_views_total: number;
    };
    most_followed_picks: {
      num_creators: number;
      creator_ids: string[];
      budget_spent_inr: number;
      real_test_views_total: number;
    };
    real_views_lift_vs_most_followed_pct: number;
    model_outperforms_most_followed: boolean;
  };
}
