"use client";

import { ArrowRight, Crosshair, ShieldAlert, Sparkles, TrendingUp, BarChart3 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

interface InteractiveLandingStageProps {
  prompt: string;
  onPromptChange: (value: string) => void;
  onSubmit: (promptText: string) => void;
  onOpenProof: () => void;
  isLoading: boolean;
}

const EXAMPLE_BRIEFS = [
  {
    tag: "SKINCARE // ₹10L",
    text: "Launching a sunscreen for college students, ₹10,00,000 budget",
  },
  {
    tag: "TECH // ₹8L",
    text: "Budget wireless earbuds launch for young professionals, ₹8,00,000 budget, avoid clickbait",
  },
  {
    tag: "FINANCE // ₹6L",
    text: "UPI savings app for first-time earners, ₹6,00,000 budget, avoid crypto and gambling",
  },
];

const AGENT_NODES = [
  {
    code: "01 // TREND SCOUT",
    title: "Topic Momentum",
    surfaceStat: "4-Week Rolling Forecast",
    unmaskedStat: "TF-IDF + KMeans · Rising / Peaking / Fading",
    unmaskedDetail: "Catches topics before saturation so budget never lands on a dead trend.",
    icon: TrendingUp,
  },
  {
    code: "02 // INFLUENCER INTEL",
    title: "Quantile Reach",
    surfaceStat: "44 Pre-Publish Features",
    unmaskedStat: "p10–p90 Range · 88.94% Real Coverage",
    unmaskedDetail: "Trained on 1,046 real posts. Beats recent-avg across all 4 follower tiers (+289% lift).",
    icon: BarChart3,
  },
  {
    code: "03 // CAMPAIGN AUDITOR",
    title: "Trust & Brand Fit",
    surfaceStat: "Isolation Forest Gate",
    unmaskedStat: "Anomaly Flags + Conflict Settlement",
    unmaskedDetail: "Flags suspicious view-to-comment spikes and settles disagreements with Trend Scout.",
    icon: ShieldAlert,
  },
];

export function InteractiveLandingStage({
  prompt,
  onPromptChange,
  onSubmit,
  onOpenProof,
  isLoading,
}: InteractiveLandingStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [activeAgent, setActiveAgent] = useState<number | null>(null);
  const [pointerActive, setPointerActive] = useState(false);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    let rafId = 0;
    let targetX = 50;
    let targetY = 38;

    const handleMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      targetX = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 100;
      targetY = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 100;
      setPointerActive(true);
      if (!rafId) {
        rafId = requestAnimationFrame(() => {
          el.style.setProperty("--mx", `${targetX.toFixed(2)}%`);
          el.style.setProperty("--my", `${targetY.toFixed(2)}%`);
          rafId = 0;
        });
      }
    };

    const handleLeave = () => setPointerActive(false);

    el.addEventListener("pointermove", handleMove);
    el.addEventListener("pointerleave", handleLeave);
    return () => {
      el.removeEventListener("pointermove", handleMove);
      el.removeEventListener("pointerleave", handleLeave);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed || isLoading) return;
    onSubmit(trimmed);
  }

  return (
    <section
      ref={stageRef}
      className="field-stage relative overflow-hidden rounded-2xl border border-[var(--field-ink)]/15 bg-[var(--field-bg)] text-[var(--field-ink)] shadow-[0_12px_40px_-12px_rgba(17,16,18,0.14)]"
      style={{ "--mx": "50%", "--my": "38%" } as React.CSSProperties}
    >
      {/* Topographic Contour Backdrop */}
      <div className="field-contours pointer-events-none absolute inset-0 opacity-65" aria-hidden="true" />

      {/* Pointer-Reactive Unmask Spotlight Layer */}
      <div
        className="field-spotlight pointer-events-none absolute inset-0"
        style={{ opacity: pointerActive ? 1 : 0.35 }}
        aria-hidden="true"
      />

      {/* Tactical Telemetry Strip */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--field-ink)]/12 bg-[var(--field-bg)]/80 px-5 py-3 backdrop-blur-sm">
        <div className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--field-mid)]">
          <span className="h-2 w-2 rounded-full bg-[var(--field-red)] animate-pulse" />
          <span className="font-bold text-[var(--field-ink)]">FIELD SYSTEM // SPEND IT RIGHT</span>
          <span className="hidden sm:inline text-[var(--field-mid)]">· ENCODE 2027 × LIVE2.AI</span>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.08em]">
          <span className="hidden md:inline-flex items-center gap-1.5 text-[var(--field-mid)]">
            <Crosshair className="h-3.5 w-3.5 text-[var(--field-red)]" aria-hidden="true" />
            Move cursor to unmask signals
          </span>
          <button
            type="button"
            onClick={onOpenProof}
            className="interactive-surface inline-flex items-center gap-1.5 rounded border border-[var(--field-ink)]/20 bg-white/75 px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--field-ink)] hover:border-[var(--field-red)] hover:text-[var(--field-red)] cursor-pointer"
          >
            <span>+289.1% Lift Proof</span>
          </button>
        </div>
      </div>

      {/* Main Editorial Hero + Prompt */}
      <div className="relative z-10 px-5 py-8 sm:px-8 sm:py-10 space-y-8">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--field-ink)]/15 bg-white/70 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--field-ink)]">
            <Sparkles className="h-3 w-3 text-[var(--field-red)]" aria-hidden="true" />
            <span>80 Anonymized Creators · 1,516 Real Posts · Gemini 3.5 + Quantile ML</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.06] text-[var(--field-ink)]">
            Decide who to back{" "}
            <span className="text-[var(--field-red)]">before</span> you spend a rupee.
          </h1>

          <p className="max-w-2xl text-base sm:text-lg leading-relaxed text-[var(--field-mid)]">
            No search forms. No spreadsheets. Describe your campaign goal and budget in plain words—three
            specialist agents resolve conflicts and build an explainable spending plan.
          </p>
        </div>

        {/* Interactive Goal Input */}
        <form onSubmit={handleFormSubmit} className="space-y-3">
          <div className="rounded-xl border border-[var(--field-ink)]/20 bg-white/95 p-2 shadow-[0_8px_28px_-8px_rgba(17,16,18,0.12)] focus-within:border-[var(--field-red)]">
            <label htmlFor="landing-goal-input" className="sr-only">
              Describe your campaign goal and budget
            </label>
            <textarea
              id="landing-goal-input"
              rows={2}
              value={prompt}
              onChange={(e) => onPromptChange(e.target.value)}
              placeholder="e.g. Launching a sunscreen for college students, ₹10,00,000 budget, avoid clickbait..."
              className="w-full resize-none bg-transparent px-3 py-2 text-base text-[var(--field-ink)] placeholder:text-[var(--field-mid)]/65 focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--field-ink)]/10 px-3 pt-2.5 pb-1">
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--field-mid)]">
                [Simulated] rate cards · Real ML predictions
              </span>
              <button
                type="submit"
                disabled={isLoading || !prompt.trim()}
                className="interactive-surface inline-flex items-center gap-2 rounded-lg bg-[var(--field-ink)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--field-red)] disabled:opacity-45 disabled:pointer-events-none cursor-pointer min-h-[44px]"
              >
                <span>{isLoading ? "Running 3 Agents..." : "Build Campaign Plan"}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* One-click Example Briefs */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--field-mid)] mr-1">
              Try Brief:
            </span>
            {EXAMPLE_BRIEFS.map((ex) => (
              <button
                key={ex.tag}
                type="button"
                disabled={isLoading}
                onClick={() => {
                  onPromptChange(ex.text);
                  onSubmit(ex.text);
                }}
                className="interactive-surface inline-flex items-center gap-2 rounded-lg border border-[var(--field-ink)]/15 bg-white/80 px-3 py-1.5 text-xs font-medium text-[var(--field-ink)] hover:border-[var(--field-red)] hover:bg-white cursor-pointer min-h-[38px]"
              >
                <span className="font-mono text-[10px] font-bold text-[var(--field-red)]">{ex.tag}</span>
                <span className="truncate max-w-[240px] sm:max-w-xs">{ex.text}</span>
              </button>
            ))}
          </div>
        </form>

        {/* Interactive Hover-to-Unmask 3-Agent Field Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-2">
          {AGENT_NODES.map((agent, idx) => {
            const Icon = agent.icon;
            const isUnmasked = activeAgent === idx;
            return (
              <div
                key={agent.code}
                onMouseEnter={() => setActiveAgent(idx)}
                onMouseLeave={() => setActiveAgent(null)}
                onClick={() => setActiveAgent(isUnmasked ? null : idx)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveAgent(isUnmasked ? null : idx);
                  }
                }}
                className={`interactive-surface relative overflow-hidden rounded-xl border p-4 cursor-pointer select-none ${
                  isUnmasked
                    ? "border-[var(--field-red)] bg-[var(--field-panel)] text-white"
                    : "border-[var(--field-ink)]/15 bg-white/80 text-[var(--field-ink)] hover:border-[var(--field-ink)]/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className={`font-mono text-[10px] font-bold uppercase tracking-[0.1em] ${
                      isUnmasked ? "text-[var(--field-red)]" : "text-[var(--field-mid)]"
                    }`}
                  >
                    {agent.code}
                  </span>
                  <Icon
                    className={`h-4 w-4 ${isUnmasked ? "text-[var(--field-red)]" : "text-[var(--field-ink)]"}`}
                    aria-hidden="true"
                  />
                </div>

                <h2 className="text-base font-bold tracking-tight">{agent.title}</h2>

                <p
                  className={`mt-1 font-mono text-xs ${
                    isUnmasked ? "text-emerald-300" : "text-[var(--field-mid)]"
                  }`}
                >
                  {isUnmasked ? agent.unmaskedStat : agent.surfaceStat}
                </p>

                <p
                  className={`mt-2 text-xs leading-relaxed ${
                    isUnmasked ? "text-neutral-300" : "text-[var(--field-mid)]/80"
                  }`}
                >
                  {isUnmasked ? agent.unmaskedDetail : "Hover or tap to unmask live ML telemetry ->"}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
