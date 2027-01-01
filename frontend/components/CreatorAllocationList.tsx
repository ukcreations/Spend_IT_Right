"use client";

import {
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import { formatCompactNumber, formatINR, formatPercent } from "@/lib/format";
import type { CreatorAllocation } from "@/lib/types";

interface CreatorAllocationListProps {
  creators: CreatorAllocation[];
}

function TrustBadge({
  status,
  brandFitScore,
}: {
  status: CreatorAllocation["audit"]["trust_status"];
  brandFitScore: number;
}) {
  const fitPct = Math.round(brandFitScore * 100);
  if (status === "verified") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-pill)] text-xs font-medium bg-[var(--status-verified-bg)] text-[var(--status-verified-fg)] border border-[var(--status-verified-border)]">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Verified · {fitPct}% fit</span>
      </span>
    );
  }
  if (status === "caution") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-pill)] text-xs font-medium bg-[var(--status-caution-bg)] text-[var(--status-caution-fg)] border border-[var(--status-caution-border)]">
        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Caution · {fitPct}% fit</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-pill)] text-xs font-medium bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border border-[var(--status-danger-border)]">
      <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
      <span>Flagged · {fitPct}% fit</span>
    </span>
  );
}

export function CreatorAllocationList({ creators }: CreatorAllocationListProps) {
  if (creators.length === 0) {
    return (
      <div className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-center">
        <p className="text-base font-medium text-[var(--text-primary)]">
          No creators fit the current constraints.
        </p>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Try raising your budget or relaxing topic exclusions in the pushback
          bar below.
        </p>
      </div>
    );
  }

  return (
    <section aria-labelledby="recommended-creators-heading" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="recommended-creators-heading"
          className="text-xl font-bold tracking-[-0.02em] text-[var(--text-primary)]"
        >
          Recommended Creators ({creators.length})
        </h2>
        <p className="text-xs text-[var(--text-muted)]">
          All identities are anonymized; pricing is simulated for planning.
        </p>
      </div>

      <div className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] divide-y divide-[var(--border-hairline)]">
        {creators.map((creator) => (
          <article
            key={creator.creator_id}
            className="p-4 sm:p-6 space-y-4"
          >
            {/* Header row: Anonymized ID, metadata, allocation */}
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-base font-semibold text-[var(--text-primary)]">
                    {creator.creator_id}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-[var(--radius-pill)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-hairline)]">
                    {creator.platform}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-[var(--radius-pill)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-hairline)]">
                    {creator.niche}
                  </span>
                  <TrustBadge
                    status={creator.audit.trust_status}
                    brandFitScore={creator.audit.brand_fit_score}
                  />
                </div>
                <p className="text-xs text-[var(--text-muted)] tabular-nums">
                  {creator.follower_tier} tier ·{" "}
                  {formatCompactNumber(creator.follower_count)} followers ·{" "}
                  {creator.predicted_per_post.sample_size} historical posts
                </p>
              </div>

              <div className="sm:text-right shrink-0">
                <div className="flex sm:justify-end items-center gap-2">
                  <span className="font-mono text-lg font-bold text-[var(--text-primary)] tabular-nums">
                    {formatINR(creator.total_cost_inr)}
                  </span>
                  {creator.is_simulated && (
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded-[var(--radius-control)] bg-[var(--accent-soft)] text-[var(--accent-primary)] border border-[#f2cfc2]">
                      {creator.pricing_label || "[Simulated]"}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--text-secondary)] tabular-nums mt-0.5">
                  {creator.posts_count}{" "}
                  {creator.posts_count === 1 ? "post" : "posts"} ·{" "}
                  {creator.deliverable} ({formatINR(creator.unit_price_inr)}/post)
                </p>
              </div>
            </div>

            {/* Inline Conflict Resolution Callout if agent disagreement occurred */}
            {creator.conflict_detected && creator.conflict_resolution_note && (
              <div className="rounded-[var(--radius-control)] bg-[var(--status-caution-bg)] border border-[var(--status-caution-border)] px-3.5 py-2.5 flex items-start gap-2.5">
                <AlertTriangle
                  className="w-4 h-4 text-[var(--status-caution-fg)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="text-xs sm:text-sm text-[var(--status-caution-fg)] leading-snug">
                  <span className="font-semibold">Agent conflict settled: </span>
                  {creator.conflict_resolution_note}
                </p>
              </div>
            )}

            {/* Quantitative Forecast Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-[var(--radius-control)] bg-[var(--bg-subtle)] p-3.5 border border-[var(--border-hairline)]">
              <div>
                <div className="text-xs text-[var(--text-muted)]">
                  Expected views (p10–p90)
                </div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                  {formatCompactNumber(creator.predicted_views_p10)} –{" "}
                  {formatCompactNumber(creator.predicted_views_p90)}
                </div>
                <div className="text-xs text-[var(--text-secondary)] tabular-nums">
                  p50 median: {formatCompactNumber(creator.predicted_views_p50)}{" "}
                  ({creator.predicted_per_post.lift_vs_usual >= 1 ? "+" : ""}
                  {((creator.predicted_per_post.lift_vs_usual - 1) * 100).toFixed(0)}
                  % vs usual)
                </div>
              </div>

              <div>
                <div className="text-xs text-[var(--text-muted)]">
                  Expected engagements (p10–p90)
                </div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                  {formatCompactNumber(creator.expected_engagements_p10)} –{" "}
                  {formatCompactNumber(creator.expected_engagements_p90)}
                </div>
                <div className="text-xs text-[var(--text-secondary)] tabular-nums">
                  ER p50:{" "}
                  {formatPercent(
                    creator.predicted_per_post.engagement_rate_p50 * 100,
                    2
                  )}{" "}
                  · {formatCompactNumber(creator.roi_views_per_1k_inr)} views / ₹1K
                </div>
              </div>

              <div>
                <div className="text-xs text-[var(--text-muted)]">
                  Trend & confidence
                </div>
                {creator.trend_signal ? (
                  <div className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-[var(--text-primary)]">
                    <TrendingUp
                      className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {creator.trend_signal.topic_label} (
                      {creator.trend_signal.growth_rate_pct >= 0 ? "+" : ""}
                      {creator.trend_signal.growth_rate_pct.toFixed(0)}%)
                    </span>
                  </div>
                ) : (
                  <div className="mt-0.5 text-sm text-[var(--text-secondary)]">
                    Evergreen baseline fit
                  </div>
                )}
                <div className="text-xs text-[var(--text-muted)] truncate">
                  {creator.predicted_per_post.confidence_note}
                </div>
              </div>
            </div>

            {/* Plain-English Decision Reasoning */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
              <div>
                <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                  Why backed
                </h3>
                <p className="mt-1 text-sm text-[var(--text-secondary)] leading-relaxed">
                  {creator.why_backed}
                </p>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                  What was given up
                </h3>
                <p className="mt-1 text-sm text-[var(--text-secondary)] leading-relaxed">
                  {creator.what_was_given_up}
                </p>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                  What could prove us wrong
                </h3>
                <p className="mt-1 text-sm text-[var(--text-secondary)] leading-relaxed">
                  {creator.what_could_prove_wrong}
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
