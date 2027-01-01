"""Pydantic schemas for the Influencer Campaign Orchestrator API."""

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


class ParsedGoal(BaseModel):
    """Structured representation of a plain-English campaign prompt."""

    raw_prompt: str
    target_audience: str
    inferred_topics: list[str]
    target_niches: list[str]
    avoid_topics: list[str]
    budget_inr: int = Field(gt=0)
    primary_kpi: Literal["views", "engagement", "balanced"]
    parser_mode: Literal["llm", "llm_gemini", "deterministic"] = "deterministic"


class PlanGenerateRequest(BaseModel):
    """Request body for POST /api/plan/generate."""

    prompt: str = Field(..., min_length=3, description="Plain-English campaign brief.")
    cutoff_date: str | None = Field(
        default=None,
        description="Optional ISO cutoff date for strictly causal ML evaluation.",
    )
    max_creators: int = Field(default=10, ge=1, le=30)
    max_posts_per_creator: int = Field(default=3, ge=1, le=5)
    avoid_topics: list[str] | None = Field(
        default=None,
        description="Optional explicit topics to avoid in addition to prompt-parsed ones.",
    )


class CreatorPrediction(BaseModel):
    """Quantile prediction from Influencer Intel."""

    p10: float
    p50: float
    p90: float
    engagement_rate_p10: float
    engagement_rate_p50: float
    engagement_rate_p90: float
    usual_views: float
    lift_vs_usual: float
    sample_size: int
    confidence_note: str


class CreatorAuditSummary(BaseModel):
    """Trust & brand-fit audit from Campaign Auditor."""

    trust_status: Literal["verified", "caution", "suspicious"]
    anomaly_flags: list[str]
    brand_fit_score: float
    fit_reason: str


class TrendSignal(BaseModel):
    """Matched topic trajectory from Trend Scout."""

    topic_label: str
    trajectory: str
    growth_rate_pct: float
    trend_confidence: float
    relevance_score: float


class CreatorAllocation(BaseModel):
    """A single creator selected into the campaign plan."""

    creator_id: str
    platform: str
    niche: str
    follower_tier: str
    follower_count: int
    posts_count: int
    unit_price_inr: int
    total_cost_inr: int
    deliverable: str
    is_simulated: bool = True
    pricing_label: str = "[Simulated]"
    predicted_views_p10: float
    predicted_views_p50: float
    predicted_views_p90: float
    expected_engagements_p10: float
    expected_engagements_p50: float
    expected_engagements_p90: float
    predicted_per_post: CreatorPrediction
    audit: CreatorAuditSummary
    trend_signal: TrendSignal | None = None
    roi_views_per_1k_inr: float
    conflict_detected: bool = False
    conflict_resolution_note: str | None = None
    why_backed: str
    what_was_given_up: str
    what_could_prove_wrong: str


class ExcludedCreator(BaseModel):
    """A candidate creator excluded or skipped during conflict resolution / optimization."""

    creator_id: str
    platform: str
    niche: str
    trust_status: str
    brand_fit_score: float
    predicted_views_p50: float
    unit_price_inr: int
    is_simulated: bool = True
    exclusion_reason: str
    conflict_resolution_note: str | None = None


class ConflictRecord(BaseModel):
    """Explicit record of a disagreement between ML agents and how it was settled."""

    creator_id: str
    conflict_type: str
    signals: dict[str, Any]
    resolution: str
    conflict_resolution_note: str


class PlanTotals(BaseModel):
    """Aggregated budget and p10-p90 outcome totals for the plan."""

    budget_inr: int
    budget_spent_inr: int
    budget_remaining_inr: int
    total_posts: int
    num_creators: int
    is_simulated_pricing: bool = True
    pricing_disclaimer: str
    expected_views_p10: float
    expected_views_p50: float
    expected_views_p90: float
    expected_engagements_p10: float
    expected_engagements_p50: float
    expected_engagements_p90: float
    blended_cpm_p50_inr: float


class PlanExplainability(BaseModel):
    """Plan-level anti-hallucination narrative grounded in ML outputs."""

    why_backed: str
    what_was_given_up: str
    what_could_prove_wrong: str


class CampaignPlanResponse(BaseModel):
    """Full response payload for POST /api/plan/generate."""

    plan_id: str
    parsed_goal: ParsedGoal
    selected_creators: list[CreatorAllocation]
    excluded_or_skipped: list[ExcludedCreator]
    conflicts_resolved: list[ConflictRecord]
    trend_summary: dict[str, Any]
    totals: PlanTotals
    explainability: PlanExplainability


class PlanRefineRequest(BaseModel):
    """Request body for POST /api/plan/refine."""

    previous_plan: CampaignPlanResponse
    pushback: str = Field(..., min_length=2, description="Natural-language pushback.")
    cutoff_date: str | None = None


class PlanDiff(BaseModel):
    """Before/after diff produced by interactive pushback refinement."""

    budget_before_inr: int
    budget_after_inr: int
    spent_before_inr: int
    spent_after_inr: int
    expected_views_p50_before: float
    expected_views_p50_after: float
    expected_views_p50_delta: float
    added_creators: list[str]
    removed_creators: list[str]
    modified_posts: list[dict[str, Any]]


class PlanRefineResponse(BaseModel):
    """Response payload for POST /api/plan/refine."""

    pushback_type: Literal[
        "budget_change",
        "why_not_creator",
        "swap_creator",
        "avoid_topic_or_safety",
        "general_refinement",
    ]
    explanation: str
    diff: PlanDiff
    updated_plan: CampaignPlanResponse
