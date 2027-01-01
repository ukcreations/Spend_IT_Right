"use client";

import { ArrowRight, MessageSquareText, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { formatCompactNumber, formatINR } from "@/lib/format";
import type { PlanRefineResponse } from "@/lib/types";

export const QUICK_PUSHBACKS = [
  "Cut budget to ₹6,00,000",
  "Why not Creator_022?",
  "Swap for safer creators",
] as const;

interface PlanDiffBannerProps {
  refineResult: PlanRefineResponse;
  onDismiss: () => void;
}

export function PlanDiffBanner({
  refineResult,
  onDismiss,
}: PlanDiffBannerProps) {
  const { diff, explanation, pushback_type } = refineResult;
  const viewsDeltaSign = diff.expected_views_p50_delta >= 0 ? "+" : "";
  const viewsDeltaPositive = diff.expected_views_p50_delta >= 0;

  return (
    <section
      aria-label="Refinement comparison"
      className="mb-6 rounded-[var(--radius-card)] border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] p-4 sm:p-5 space-y-3"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Plan Updated
            </h2>
            <span className="font-mono text-xs px-2 py-0.5 rounded-[var(--radius-pill)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-hairline)]">
              {pushback_type.replace(/_/g, " ")}
            </span>
          </div>
          <p className="mt-1 text-sm text-[var(--text-secondary)] leading-relaxed">
            {explanation}
          </p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss refinement summary"
          className="interactive-surface p-2 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[var(--radius-control)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[var(--border-hairline)] text-xs sm:text-sm">
        <div>
          <span className="text-[var(--text-muted)] block text-xs">
            Budget (before → after)
          </span>
          <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
            {formatINR(diff.budget_before_inr)} → {formatINR(diff.budget_after_inr)}
          </span>
        </div>

        <div>
          <span className="text-[var(--text-muted)] block text-xs">
            Allocated Spend (before → after)
          </span>
          <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
            {formatINR(diff.spent_before_inr)} → {formatINR(diff.spent_after_inr)}
          </span>
        </div>

        <div>
          <span className="text-[var(--text-muted)] block text-xs">
            Expected Views p50 (before → after)
          </span>
          <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
            {formatCompactNumber(diff.expected_views_p50_before)} →{" "}
            {formatCompactNumber(diff.expected_views_p50_after)}{" "}
            <span
              className={
                viewsDeltaPositive
                  ? "text-[var(--status-verified-fg)]"
                  : "text-[var(--status-danger-fg)]"
              }
            >
              ({viewsDeltaSign}
              {formatCompactNumber(diff.expected_views_p50_delta)})
            </span>
          </span>
        </div>
      </div>

      {(diff.added_creators.length > 0 ||
        diff.removed_creators.length > 0 ||
        diff.modified_posts.length > 0) && (
        <div className="flex flex-wrap gap-3 pt-2 text-xs text-[var(--text-secondary)]">
          {diff.added_creators.length > 0 && (
            <span>
              <strong className="text-[var(--status-verified-fg)]">Added:</strong>{" "}
              <span className="font-mono">{diff.added_creators.join(", ")}</span>
            </span>
          )}
          {diff.removed_creators.length > 0 && (
            <span>
              <strong className="text-[var(--status-danger-fg)]">Removed:</strong>{" "}
              <span className="font-mono">
                {diff.removed_creators.join(", ")}
              </span>
            </span>
          )}
          {diff.modified_posts.length > 0 && (
            <span>
              <strong>Adjusted posts:</strong> {diff.modified_posts.length}
            </span>
          )}
        </div>
      )}
    </section>
  );
}

interface PushbackBarProps {
  onPushback: (text: string) => void;
  isRefining: boolean;
}

export function PushbackBar({ onPushback, isRefining }: PushbackBarProps) {
  const [input, setInput] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (trimmed.length < 2 || isRefining) return;
    onPushback(trimmed);
    setInput("");
  }

  return (
    <div
      role="region"
      aria-label="Interactive plan pushback"
      className="fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]/95 backdrop-blur-md"
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-3 space-y-2.5">
        {/* Quick Pushback Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          <span className="text-xs text-[var(--text-muted)] shrink-0 inline-flex items-center gap-1">
            <MessageSquareText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Push back:</span>
          </span>
          {QUICK_PUSHBACKS.map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={isRefining}
              onClick={() => onPushback(chip)}
              className="interactive-surface shrink-0 text-xs font-medium px-3 py-1.5 min-h-[36px] sm:min-h-[32px] rounded-[var(--radius-pill)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-hairline)] cursor-pointer disabled:opacity-50"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Custom Pushback Form */}
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <label htmlFor="pushback-input" className="sr-only">
            Ask a question or push back on this plan
          </label>
          <input
            id="pushback-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isRefining}
            placeholder="Challenge the plan (e.g. 'Cut budget to ₹6,00,000' or 'Why not Creator_022?')"
            className="min-w-0 flex-1 min-h-[44px] px-3.5 py-2 rounded-[var(--radius-control)] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isRefining || input.trim().length < 2}
            className="interactive-surface inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-[var(--radius-control)] bg-[var(--bg-ink)] text-[var(--text-inverse)] text-sm font-semibold hover:bg-[#2a2926] disabled:opacity-45 disabled:pointer-events-none cursor-pointer shrink-0"
          >
            <span>{isRefining ? "Refining..." : "Refine"}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}
