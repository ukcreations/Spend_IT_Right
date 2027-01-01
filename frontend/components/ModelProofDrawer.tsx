"use client";

import { AlertCircle, CheckCircle2, X, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { ApiError, fetchValidationSummary } from "@/lib/api";
import { formatCompactNumber, formatINR, formatPercent } from "@/lib/format";
import type { ValidationSummaryResponse } from "@/lib/types";

interface ModelProofDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ModelProofDrawer({ isOpen, onClose }: ModelProofDrawerProps) {
  const [data, setData] = useState<ValidationSummaryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || data) return;
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchValidationSummary();
        if (active) setData(res);
      } catch (err) {
        if (active) {
          setError(
            err instanceof ApiError
              ? err.message
              : "Could not load validation report."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [isOpen, data]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="model-proof-title"
      className="fixed inset-0 z-50 flex justify-end"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 bg-[#141413]/40"
      />

      {/* Drawer Panel */}
      <div className="relative z-10 w-full max-w-2xl h-full overflow-y-auto bg-[var(--bg-canvas)] border-l border-[var(--border-hairline)] shadow-[var(--shadow-drawer)] p-5 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
          <div className="min-w-0">
            <h2
              id="model-proof-title"
              className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[var(--text-primary)]"
            >
              Model Proof & Honest Validation
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Causal time-split evaluation (pre-publish features only), including
              where the model fails.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Model Proof drawer"
            className="interactive-surface p-2 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[var(--radius-control)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {loading && (
          <div className="space-y-4 animate-pulse" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-32 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
              />
            ))}
          </div>
        )}

        {error && (
          <div className="rounded-[var(--radius-card)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-4 space-y-3">
            <div className="flex items-start gap-2.5 text-[var(--status-danger-fg)]">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-sm font-medium">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setData(null);
                setError(null);
              }}
              className="interactive-surface min-h-[44px] px-4 py-2 rounded-[var(--radius-control)] bg-[var(--bg-surface)] border border-[var(--status-danger-border)] text-sm font-semibold text-[var(--status-danger-fg)] cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {data && (
          <div className="space-y-6">
            {/* Model Spec Strip */}
            <div className="rounded-[var(--radius-control)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 flex flex-wrap gap-4 text-xs">
              <div>
                <span className="text-[var(--text-muted)] block">Architecture</span>
                <span className="font-mono font-semibold text-[var(--text-primary)]">
                  {data.model_type}
                </span>
              </div>
              <div>
                <span className="text-[var(--text-muted)] block">Features</span>
                <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                  {data.features_count} pre-publish
                </span>
              </div>
              <div>
                <span className="text-[var(--text-muted)] block">Leakage Guard</span>
                <span className="font-mono font-semibold text-[var(--status-verified-fg)]">
                  {data.strict_pre_publish_only ? "Strict causal" : "Relaxed"}
                </span>
              </div>
            </div>

            {/* Check 1: Time-Split Accuracy */}
            <section className="rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 space-y-3">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                Check 1 — Causal Time-Split Accuracy
              </h3>
              <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                Trained on {data.check_1_time_split_accuracy.n_train_posts} earlier
                posts; evaluated out-of-time on{" "}
                {data.check_1_time_split_accuracy.n_test_posts} held-out future posts.
              </p>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="rounded-[var(--radius-control)] bg-[var(--bg-subtle)] p-3">
                  <div className="text-xs text-[var(--text-muted)]">Views (p50)</div>
                  <div className="font-mono text-sm font-semibold text-[var(--text-primary)] tabular-nums mt-1">
                    MAE {formatCompactNumber(data.check_1_time_split_accuracy.views.mae)}
                  </div>
                  <div className="font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                    MAPE {formatPercent(data.check_1_time_split_accuracy.views.mape_pct)} · RMSE{" "}
                    {formatCompactNumber(data.check_1_time_split_accuracy.views.rmse)}
                  </div>
                </div>
                <div className="rounded-[var(--radius-control)] bg-[var(--bg-subtle)] p-3">
                  <div className="text-xs text-[var(--text-muted)]">
                    Engagement Rate (p50)
                  </div>
                  <div className="font-mono text-sm font-semibold text-[var(--text-primary)] tabular-nums mt-1">
                    MAE{" "}
                    {formatPercent(
                      data.check_1_time_split_accuracy.engagement_rate.mae * 100,
                      2
                    )}
                  </div>
                  <div className="font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                    MAPE{" "}
                    {formatPercent(
                      data.check_1_time_split_accuracy.engagement_rate.mape_pct
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Check 2: Baseline Comparison & Where the Model Fails */}
            <section className="rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 space-y-4">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                Check 2 — Baseline Comparison & Where It Fails
              </h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed rounded-[var(--radius-control)] bg-[var(--status-caution-bg)] border border-[var(--status-caution-border)] p-3.5 text-[var(--status-caution-fg)]">
                {data.check_2_baseline_comparison.honest_assessment}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {Object.entries(data.check_2_baseline_comparison.by_follower_tier).map(
                  ([tier, info]) => (
                    <div
                      key={tier}
                      className="rounded-[var(--radius-control)] border border-[var(--border-hairline)] p-3 flex items-start justify-between gap-2"
                    >
                      <div>
                        <div className="text-xs font-semibold capitalize text-[var(--text-primary)]">
                          {tier} tier ({info.count} posts)
                        </div>
                        <div className="font-mono text-xs text-[var(--text-secondary)] tabular-nums mt-0.5">
                          Model MAE {formatCompactNumber(info.model_mae)} vs Avg{" "}
                          {formatCompactNumber(info.recent_5_avg_mae)}
                        </div>
                      </div>
                      {info.model_beats_recent_5_avg ? (
                        <CheckCircle2
                          className="w-4 h-4 text-[var(--status-verified-fg)] shrink-0"
                          aria-label="Beats baseline"
                        />
                      ) : (
                        <XCircle
                          className="w-4 h-4 text-[var(--status-danger-fg)] shrink-0"
                          aria-label="Trails baseline"
                        />
                      )}
                    </div>
                  )
                )}
              </div>
            </section>

            {/* Check 3: Confidence Calibration */}
            <section className="rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 space-y-3">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                Check 3 — p10–p90 Confidence Calibration
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="rounded-[var(--radius-control)] bg-[var(--bg-subtle)] p-3">
                  <div className="text-xs text-[var(--text-muted)]">Target vs Views</div>
                  <div className="font-mono text-sm font-semibold text-[var(--text-primary)] tabular-nums mt-1">
                    {formatPercent(data.check_3_confidence_calibration.views_coverage_pct)} /{" "}
                    {formatPercent(data.check_3_confidence_calibration.target_coverage_pct, 0)}
                  </div>
                </div>
                <div className="rounded-[var(--radius-control)] bg-[var(--bg-subtle)] p-3">
                  <div className="text-xs text-[var(--text-muted)]">
                    Engagement Coverage
                  </div>
                  <div className="font-mono text-sm font-semibold text-[var(--text-primary)] tabular-nums mt-1">
                    {formatPercent(
                      data.check_3_confidence_calibration.engagement_rate_coverage_pct
                    )}
                  </div>
                </div>
                <div className="rounded-[var(--radius-control)] bg-[var(--bg-subtle)] p-3">
                  <div className="text-xs text-[var(--text-muted)]">
                    Tail Misses (&lt;p10 / &gt;p90)
                  </div>
                  <div className="font-mono text-sm font-semibold text-[var(--text-primary)] tabular-nums mt-1">
                    {formatPercent(data.check_3_confidence_calibration.views_below_p10_pct)} /{" "}
                    {formatPercent(data.check_3_confidence_calibration.views_above_p90_pct)}
                  </div>
                </div>
              </div>
            </section>

            {/* Check 4: Plan Backtest */}
            <section className="rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  Check 4 — Real-Outcome Plan Backtest
                </h3>
                <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-[var(--radius-pill)] bg-[var(--status-verified-bg)] text-[var(--status-verified-fg)] border border-[var(--status-verified-border)]">
                  +{data.check_4_plan_backtest.real_views_lift_vs_most_followed_pct}% vs
                  most-followed
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Brief: {data.check_4_plan_backtest.brief_reference}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-[var(--radius-control)] bg-[var(--bg-subtle)] p-3">
                  <div className="text-xs text-[var(--text-muted)]">
                    Model Picks ({data.check_4_plan_backtest.model_picks.num_creators}{" "}
                    creators)
                  </div>
                  <div className="font-mono text-sm font-semibold text-[var(--text-primary)] tabular-nums mt-1">
                    {formatCompactNumber(
                      data.check_4_plan_backtest.model_picks.real_test_views_total
                    )}{" "}
                    real views
                  </div>
                  <div className="font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                    Spend:{" "}
                    {formatINR(
                      data.check_4_plan_backtest.model_picks.budget_spent_inr
                    )}
                  </div>
                </div>
                <div className="rounded-[var(--radius-control)] bg-[var(--bg-subtle)] p-3">
                  <div className="text-xs text-[var(--text-muted)]">
                    Most-Followed Baseline (
                    {data.check_4_plan_backtest.most_followed_picks.num_creators}{" "}
                    creators)
                  </div>
                  <div className="font-mono text-sm font-semibold text-[var(--text-primary)] tabular-nums mt-1">
                    {formatCompactNumber(
                      data.check_4_plan_backtest.most_followed_picks
                        .real_test_views_total
                    )}{" "}
                    real views
                  </div>
                  <div className="font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                    Spend:{" "}
                    {formatINR(
                      data.check_4_plan_backtest.most_followed_picks
                        .budget_spent_inr
                    )}
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
