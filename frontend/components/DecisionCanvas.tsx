"use client";

import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Info,
  Scale,
} from "lucide-react";
import { useState } from "react";
import { formatCompactNumber, formatINR } from "@/lib/format";
import type { CampaignPlanResponse } from "@/lib/types";
import { CreatorAllocationList } from "./CreatorAllocationList";

interface DecisionCanvasProps {
  plan: CampaignPlanResponse;
}

export function DecisionCanvas({ plan }: DecisionCanvasProps) {
  const [showExcluded, setShowExcluded] = useState(false);
  const { totals, parsed_goal, explainability, conflicts_resolved, excluded_or_skipped } =
    plan;

  const budgetUtilizationPct =
    totals.budget_inr > 0
      ? Math.round((totals.budget_spent_inr / totals.budget_inr) * 100)
      : 0;

  return (
    <div className="space-y-8 pb-36">
      {/* Plan Summary Bar */}
      <section
        aria-labelledby="plan-summary-heading"
        className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] p-5 sm:p-6 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="plan-summary-heading"
              className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[var(--text-primary)] [overflow-wrap:break-word]"
            >
              Campaign Decision Plan
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)] [overflow-wrap:break-word]">
              {parsed_goal.raw_prompt}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {totals.is_simulated_pricing && (
              <span
                title={totals.pricing_disclaimer}
                className="inline-flex items-center gap-1.5 font-mono text-xs font-medium px-2.5 py-1 rounded-[var(--radius-control)] bg-[var(--accent-soft)] text-[var(--accent-primary)] border border-[#f2cfc2]"
              >
                <Info className="w-3.5 h-3.5" aria-hidden="true" />
                <span>[Simulated Pricing]</span>
              </span>
            )}
            <span className="font-mono text-xs px-2.5 py-1 rounded-[var(--radius-control)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-hairline)]">
              KPI: {parsed_goal.primary_kpi}
            </span>
          </div>
        </div>

        {/* 4 Key Decision Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-[var(--border-hairline)]">
          <div>
            <div className="text-xs text-[var(--text-muted)]">Total Budget</div>
            <div className="mt-1 font-mono text-xl sm:text-2xl font-bold text-[var(--text-primary)] tabular-nums">
              {formatINR(totals.budget_inr)}
            </div>
            <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {parsed_goal.target_audience}
            </div>
          </div>

          <div>
            <div className="text-xs text-[var(--text-muted)]">
              Allocated Spend
            </div>
            <div className="mt-1 font-mono text-xl sm:text-2xl font-bold text-[var(--text-primary)] tabular-nums">
              {formatINR(totals.budget_spent_inr)}
            </div>
            <div className="mt-0.5 text-xs text-[var(--text-secondary)] tabular-nums">
              {budgetUtilizationPct}% used · {formatINR(totals.budget_remaining_inr)}{" "}
              unspent
            </div>
          </div>

          <div>
            <div className="text-xs text-[var(--text-muted)]">
              Expected Views (p10–p90)
            </div>
            <div className="mt-1 font-mono text-xl sm:text-2xl font-bold text-[var(--text-primary)] tabular-nums">
              {formatCompactNumber(totals.expected_views_p10)} –{" "}
              {formatCompactNumber(totals.expected_views_p90)}
            </div>
            <div className="mt-0.5 text-xs text-[var(--text-secondary)] tabular-nums">
              p50 median: {formatCompactNumber(totals.expected_views_p50)} · CPM{" "}
              {formatINR(totals.blended_cpm_p50_inr)}
            </div>
          </div>

          <div>
            <div className="text-xs text-[var(--text-muted)]">
              Confidence & Scope
            </div>
            <div className="mt-1 font-mono text-xl sm:text-2xl font-bold text-[var(--text-primary)] tabular-nums">
              {totals.num_creators} creators
            </div>
            <div className="mt-0.5 text-xs text-[var(--text-secondary)] tabular-nums">
              {totals.total_posts} total posts · 80% target interval
            </div>
          </div>
        </div>

        {/* Parsed Niches & Avoidances */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
          <span className="font-medium text-[var(--text-primary)]">
            Target niches:
          </span>
          {parsed_goal.target_niches.map((niche) => (
            <span
              key={niche}
              className="px-2 py-0.5 rounded-[var(--radius-pill)] bg-[var(--bg-subtle)] border border-[var(--border-hairline)]"
            >
              {niche}
            </span>
          ))}
          {parsed_goal.avoid_topics.length > 0 && (
            <>
              <span className="ml-2 font-medium text-[var(--text-primary)]">
                Avoiding:
              </span>
              {parsed_goal.avoid_topics.map((topic) => (
                <span
                  key={topic}
                  className="px-2 py-0.5 rounded-[var(--radius-pill)] bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border border-[var(--status-danger-border)]"
                >
                  {topic}
                </span>
              ))}
            </>
          )}
        </div>

        {/* Plan-Level Anti-Hallucination Reasoning */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4 border-t border-[var(--border-hairline)]">
          <div>
            <h3 className="text-xs font-semibold text-[var(--text-primary)]">
              Why this plan is backed
            </h3>
            <p className="mt-1 text-sm text-[var(--text-secondary)] leading-relaxed">
              {explainability.why_backed}
            </p>
          </div>
          <div>
            <h3 className="text-xs font-semibold text-[var(--text-primary)]">
              What was given up
            </h3>
            <p className="mt-1 text-sm text-[var(--text-secondary)] leading-relaxed">
              {explainability.what_was_given_up}
            </p>
          </div>
          <div>
            <h3 className="text-xs font-semibold text-[var(--text-primary)]">
              What could prove us wrong
            </h3>
            <p className="mt-1 text-sm text-[var(--text-secondary)] leading-relaxed">
              {explainability.what_could_prove_wrong}
            </p>
          </div>
        </div>

        {totals.pricing_disclaimer && (
          <p className="text-xs text-[var(--text-muted)] pt-2 border-t border-[var(--border-hairline)]">
            {totals.pricing_disclaimer}
          </p>
        )}
      </section>

      {/* Conflict Resolution Callouts */}
      {conflicts_resolved.length > 0 && (
        <section
          aria-labelledby="conflicts-resolved-heading"
          className="rounded-[var(--radius-card)] border border-[var(--status-caution-border)] bg-[var(--status-caution-bg)] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-start gap-2.5">
            <Scale
              className="w-5 h-5 text-[var(--status-caution-fg)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <h2
                id="conflicts-resolved-heading"
                className="text-lg font-bold tracking-[-0.015em] text-[var(--status-caution-fg)]"
              >
                Agent Conflict Resolution ({conflicts_resolved.length})
              </h2>
              <p className="text-sm text-[var(--status-caution-fg)] opacity-90">
                Where Trend Scout, Influencer Intel, and Campaign Auditor
                disagreed, and how the orchestrator settled each case.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {conflicts_resolved.map((conflict, idx) => (
              <div
                key={`${conflict.creator_id}-${conflict.conflict_type}-${idx}`}
                className="rounded-[var(--radius-control)] bg-[var(--bg-surface)] border border-[var(--status-caution-border)] p-3.5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-[var(--text-primary)]">
                      {conflict.creator_id}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-[var(--radius-pill)] bg-[var(--status-caution-bg)] text-[var(--status-caution-fg)] border border-[var(--status-caution-border)]">
                      {conflict.conflict_type.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {conflict.conflict_resolution_note}
                  </p>
                </div>
                <span className="font-mono text-xs font-medium px-2.5 py-1 rounded-[var(--radius-control)] bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-hairline)] shrink-0 self-start">
                  {conflict.resolution}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recommended Creators List */}
      <CreatorAllocationList creators={plan.selected_creators} />

      {/* Excluded & Skipped Candidates (Collapsible Audit Trail) */}
      {excluded_or_skipped.length > 0 && (
        <section
          aria-labelledby="excluded-creators-heading"
          className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
        >
          <button
            type="button"
            onClick={() => setShowExcluded((prev) => !prev)}
            aria-expanded={showExcluded}
            className="interactive-surface w-full px-5 py-4 min-h-[48px] flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[var(--bg-subtle)] rounded-[var(--radius-card)]"
          >
            <div className="flex items-center gap-2.5">
              <AlertTriangle
                className="w-4 h-4 text-[var(--text-muted)] shrink-0"
                aria-hidden="true"
              />
              <h2
                id="excluded-creators-heading"
                className="text-sm font-semibold text-[var(--text-primary)]"
              >
                Excluded or Skipped Candidates ({excluded_or_skipped.length})
              </h2>
            </div>
            {showExcluded ? (
              <ChevronUp className="w-4 h-4 text-[var(--text-muted)]" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[var(--text-muted)]" aria-hidden="true" />
            )}
          </button>

          {showExcluded && (
            <div className="border-t border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
              {excluded_or_skipped.map((item) => (
                <div
                  key={item.creator_id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-semibold text-[var(--text-primary)]">
                        {item.creator_id}
                      </span>
                      <span className="text-xs text-[var(--text-muted)]">
                        {item.platform} · {item.niche} · {item.trust_status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)]">
                      {item.exclusion_reason}
                    </p>
                  </div>
                  <div className="font-mono text-xs text-[var(--text-muted)] tabular-nums shrink-0">
                    {formatINR(item.unit_price_inr)}/post · p50{" "}
                    {formatCompactNumber(item.predicted_views_p50)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
