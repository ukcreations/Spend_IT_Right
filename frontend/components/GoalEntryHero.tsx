"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import type { FormEvent } from "react";

export const EXAMPLE_BRIEFS = [
  "Launching a sunscreen for college students, ₹10,00,000 budget",
  "Promoting a zero-sugar cold brew coffee for young professionals, ₹5,00,000 budget, focus on high engagement",
  "Launching a budget mechanical keyboard for developers and gamers, ₹8,00,000 budget, avoid crypto or gambling",
] as const;

interface GoalEntryHeroProps {
  prompt: string;
  onPromptChange: (value: string) => void;
  onSubmit: (promptText: string) => void;
  isLoading: boolean;
  compact?: boolean;
}

export function GoalEntryHero({
  prompt,
  onPromptChange,
  onSubmit,
  isLoading,
  compact = false,
}: GoalEntryHeroProps) {
  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (trimmed.length < 3 || isLoading) return;
    onSubmit(trimmed);
  }

  return (
    <section
      aria-label="Campaign brief"
      className={compact ? "py-4" : "py-10 sm:py-16"}
    >
      <div className="mx-auto max-w-3xl">
        {!compact && (
          <div className="mb-8">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[var(--text-primary)] leading-[1.15] [overflow-wrap:break-word]">
              Decide who to back before you spend a rupee.
            </h1>
            <p className="mt-3 text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-2xl">
              Enter your campaign goal and budget. Our planning engine weighs
              predicted reach, creator trust, and topic momentum into one
              defensible allocation.
            </p>
          </div>
        )}

        <form
          onSubmit={handleFormSubmit}
          className="rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] p-3 sm:p-4"
        >
          <label htmlFor="campaign-prompt-input" className="sr-only">
            Describe your campaign goal and budget
          </label>
          <textarea
            id="campaign-prompt-input"
            rows={compact ? 2 : 3}
            value={prompt}
            onChange={(e) => onPromptChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                const trimmed = prompt.trim();
                if (trimmed.length >= 3 && !isLoading) {
                  onSubmit(trimmed);
                }
              }
            }}
            placeholder="Describe your campaign goal & budget..."
            disabled={isLoading}
            className="w-full resize-none bg-transparent text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none leading-relaxed disabled:opacity-60"
          />

          <div className="mt-3 pt-3 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-xs text-[var(--text-muted)]">
              Includes p10–p90 reach bands, conflict checks, and simulated rate
              estimates.
            </p>
            <button
              type="submit"
              disabled={isLoading || prompt.trim().length < 3}
              className="interactive-surface inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[var(--radius-control)] bg-[var(--bg-ink)] text-[var(--text-inverse)] text-sm font-semibold hover:bg-[#2a2926] disabled:opacity-45 disabled:pointer-events-none cursor-pointer shrink-0"
            >
              <span>{isLoading ? "Building plan..." : "Build Campaign Plan"}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </form>

        {!compact && (
          <div className="mt-5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] mb-2.5">
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>Try an example brief</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
              {EXAMPLE_BRIEFS.map((example) => (
                <button
                  key={example}
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    onPromptChange(example);
                    onSubmit(example);
                  }}
                  className="interactive-surface text-left text-sm px-3.5 py-2.5 min-h-[44px] rounded-[var(--radius-control)] bg-[var(--bg-subtle)] hover:bg-[#eae4da] text-[var(--text-primary)] border border-[var(--border-hairline)] cursor-pointer disabled:opacity-50"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
