"use client";

import { ArrowRight, FileCheck2, ShieldCheck, Sparkles, TrendingUp } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CrystallineCanvas } from "@/components/CrystallineCanvas";
import { ModelProofDrawer } from "@/components/ModelProofDrawer";

const EXAMPLE_BRIEF =
  "Launching a sunscreen for college students, ₹10,00,000 budget";

const AGENTS = [
  {
    index: "01",
    name: "Trend Scout",
    discipline: "Topic Growth Forecasting",
    summary:
      "Tracks 4-week rolling topic momentum and engagement velocity so campaigns back rising conversations before they peak.",
    detail: "TF-IDF + KMeans clustering · rising / peaking / stable / fading",
    icon: TrendingUp,
  },
  {
    index: "02",
    name: "Influencer Intel",
    discipline: "Quantile Outcome Prediction",
    summary:
      "Six GradientBoosting quantile models trained on 1,046 chronological past posts predict p10–p90 views and engagement intervals.",
    detail: "44 pre-publish causal features · 88.94% views interval coverage",
    icon: Sparkles,
  },
  {
    index: "03",
    name: "Campaign Auditor",
    discipline: "Anomaly & Brand-Fit Guard",
    summary:
      "Flags suspicious view spikes with flat comments using Isolation Forest and scores semantic alignment against avoid-topic rules.",
    detail: "verified / caution / suspicious · objective checkable evidence",
    icon: ShieldCheck,
  },
];

const VALIDATION_METRICS = [
  {
    label: "Plan Backtest Lift",
    value: "+289.12%",
    note: "5.91M vs 1.52M real test views on ₹10L budget",
  },
  {
    label: "80% Calibration",
    value: "88.94%",
    note: "Real future test posts inside p10–p90 range",
  },
  {
    label: "Follower Tiers Beaten",
    value: "4 / 4",
    note: "Beats recent-5-post avg in nano, micro, mid & macro",
  },
  {
    label: "Public Corpus",
    value: "80 Creators",
    note: "1,516 posts (1,046 train / 470 test), anonymized",
  },
];

export default function LandingPage() {
  const router = useRouter();
  const [quickPrompt, setQuickPrompt] = useState("");
  const [isProofOpen, setIsProofOpen] = useState(false);

  function handleLaunch(e: FormEvent) {
    e.preventDefault();
    const trimmed = quickPrompt.trim();
    if (trimmed) {
      router.push(`/copilot?prompt=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/copilot");
    }
  }

  return (
    <div className="relative min-h-screen bg-[var(--abyss-bg)] text-[var(--abyss-ink)] selection:bg-[#dbe7f0]/20 selection:text-[var(--abyss-ink)]">
      {/* Procedural Three.js Crystalline Ice & Dust Canvas */}
      <CrystallineCanvas />

      {/* Rimholt-inspired Floating Pill Navigation */}
      <header className="fixed top-0 left-0 right-0 z-30 pointer-events-none">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 pt-5 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="pointer-events-auto font-mono text-lg sm:text-xl font-semibold tracking-tight text-[var(--abyss-ink)]"
          >
            Spend It Right
          </Link>

          <nav
            aria-label="Primary"
            className="pointer-events-auto flex items-center gap-1 p-1 rounded-full bg-[var(--abyss-surface)] backdrop-blur-md border border-[var(--abyss-border)]"
          >
            <a
              href="#agents"
              className="px-3.5 py-2 rounded-full font-mono text-xs uppercase tracking-wider text-[var(--abyss-mist)] hover:text-[var(--abyss-ink)] transition-colors"
            >
              Agents
            </a>
            <a
              href="#proof"
              className="hidden sm:inline-block px-3.5 py-2 rounded-full font-mono text-xs uppercase tracking-wider text-[var(--abyss-mist)] hover:text-[var(--abyss-ink)] transition-colors"
            >
              Validation
            </a>
            <Link
              href="/copilot"
              className="interactive-surface px-4 py-2 rounded-full font-mono text-xs uppercase tracking-wider font-semibold bg-[var(--abyss-ice)] text-[#05080c] hover:bg-white"
            >
              Co-pilot
            </Link>
          </nav>
        </div>
      </header>

      <main className="relative z-10">
        {/* Screen 1: Above-the-Fold Hero */}
        <section className="min-h-screen flex items-center pt-24 pb-16 px-5 sm:px-8">
          <div className="mx-auto max-w-6xl w-full grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <p className="font-mono text-xs uppercase tracking-widest text-[var(--abyss-mist)]">
                ENCODE 2027 · Live2.ai Challenge · en_core
              </p>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-normal tracking-tight leading-[1.06] text-[var(--abyss-ink)]">
                Decide who to back before you spend a rupee.
              </h1>

              <p className="text-base sm:text-lg text-[var(--abyss-mist)] max-w-xl leading-relaxed">
                Describe your campaign goal and budget in plain language. Three
                specialist agents forecast outcomes, audit creator integrity,
                and settle disagreements into one defensible plan.
              </p>

              {/* Quick Goal Launcher */}
              <form
                onSubmit={handleLaunch}
                className="rounded-xl bg-[var(--abyss-surface)] backdrop-blur-md border border-[var(--abyss-border)] p-2 flex flex-col sm:flex-row gap-2 max-w-xl"
              >
                <label htmlFor="hero-brief-input" className="sr-only">
                  Campaign goal and budget
                </label>
                <input
                  id="hero-brief-input"
                  type="text"
                  value={quickPrompt}
                  onChange={(e) => setQuickPrompt(e.target.value)}
                  placeholder={EXAMPLE_BRIEF}
                  className="flex-1 min-h-[44px] px-3.5 bg-transparent text-sm text-[var(--abyss-ink)] placeholder:text-[var(--abyss-haze)] focus:outline-none"
                />
                <button
                  type="submit"
                  className="interactive-surface inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-lg bg-[var(--abyss-ice)] text-[#05080c] text-sm font-semibold hover:bg-white cursor-pointer shrink-0"
                >
                  <span>Build Plan</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      `/copilot?prompt=${encodeURIComponent(EXAMPLE_BRIEF)}`
                    )
                  }
                  className="interactive-surface min-h-[40px] px-3.5 py-1.5 rounded-full border border-[var(--abyss-border)] bg-[var(--abyss-surface)] text-xs font-mono text-[var(--abyss-mist)] hover:text-[var(--abyss-ink)] hover:border-[var(--abyss-mist)] cursor-pointer"
                >
                  Try: Sunscreen · ₹10,00,000
                </button>

                <button
                  type="button"
                  onClick={() => setIsProofOpen(true)}
                  className="interactive-surface inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-full border border-[var(--abyss-border)] text-xs font-mono text-[var(--abyss-mist)] hover:text-[var(--abyss-ink)] cursor-pointer"
                >
                  <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Inspect Model Proof</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Screen 2: The 3 Specialist Agents */}
        <section
          id="agents"
          className="py-24 px-5 sm:px-8 border-t border-[var(--abyss-border)] bg-[#03060a]/85 backdrop-blur-sm"
        >
          <div className="mx-auto max-w-6xl">
            <div className="max-w-2xl mb-14">
              <p className="font-mono text-xs uppercase tracking-widest text-[var(--abyss-haze)]">
                Three Agents · One Answer
              </p>
              <h2 className="mt-3 text-3xl sm:text-4xl font-normal tracking-tight text-[var(--abyss-ink)]">
                Built to disagree, then settle the trade-off.
              </h2>
              <p className="mt-4 text-base text-[var(--abyss-mist)] leading-relaxed">
                A rising topic means nothing if a creator&apos;s engagement is
                inflated. When Trend Scout, Influencer Intel, and Campaign
                Auditor conflict, the orchestrator caps or excludes risk and
                shows you why.
              </p>
            </div>

            <div className="divide-y divide-[var(--abyss-border)] border-y border-[var(--abyss-border)]">
              {AGENTS.map((agent) => {
                const Icon = agent.icon;
                return (
                  <div
                    key={agent.index}
                    className="py-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-start"
                  >
                    <div className="md:col-span-4 flex items-center gap-3">
                      <span className="font-mono text-xs text-[var(--abyss-haze)]">
                        {agent.index}
                      </span>
                      <Icon
                        className="w-4 h-4 text-[var(--abyss-ice)]"
                        aria-hidden="true"
                      />
                      <div>
                        <h3 className="text-xl font-normal text-[var(--abyss-ink)]">
                          {agent.name}
                        </h3>
                        <p className="font-mono text-xs text-[var(--abyss-haze)] mt-0.5">
                          {agent.discipline}
                        </p>
                      </div>
                    </div>

                    <div className="md:col-span-8 space-y-2">
                      <p className="text-base text-[var(--abyss-mist)] leading-relaxed">
                        {agent.summary}
                      </p>
                      <p className="font-mono text-xs text-[var(--abyss-haze)]">
                        {agent.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Screen 3: Honest Validation Proof & Final CTA */}
        <section
          id="proof"
          className="py-24 px-5 sm:px-8 border-t border-[var(--abyss-border)] bg-[#03060a]/90"
        >
          <div className="mx-auto max-w-6xl">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-[var(--abyss-haze)]">
                  Verified on Future Posts
                </p>
                <h2 className="mt-3 text-3xl sm:text-4xl font-normal tracking-tight text-[var(--abyss-ink)]">
                  Tested chronologically, never in-sample.
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsProofOpen(true)}
                className="interactive-surface inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-[var(--abyss-border)] text-sm font-mono text-[var(--abyss-ink)] hover:bg-[var(--abyss-surface)] cursor-pointer self-start md:self-auto"
              >
                <FileCheck2 className="w-4 h-4" aria-hidden="true" />
                <span>View Full Validation Report</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {VALIDATION_METRICS.map((m) => (
                <div
                  key={m.label}
                  className="rounded-xl border border-[var(--abyss-border)] bg-[var(--abyss-surface)] p-5 space-y-2"
                >
                  <p className="font-mono text-xs uppercase tracking-wider text-[var(--abyss-haze)]">
                    {m.label}
                  </p>
                  <p className="text-3xl font-normal tabular-nums text-[var(--abyss-ink)]">
                    {m.value}
                  </p>
                  <p className="text-sm text-[var(--abyss-mist)] leading-snug">
                    {m.note}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-16 pt-12 border-t border-[var(--abyss-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <p className="text-lg text-[var(--abyss-ink)]">
                  Ready to plan and push back on a real budget?
                </p>
                <p className="text-sm text-[var(--abyss-haze)] mt-1">
                  All creator identities are anonymized (Creator_001–080);
                  pricing and briefs are labeled [Simulated].
                </p>
              </div>
              <Link
                href="/copilot"
                className="interactive-surface inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-lg bg-[var(--abyss-ice)] text-[#05080c] text-sm font-semibold hover:bg-white shrink-0"
              >
                <span>Open Campaign Co-pilot</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <ModelProofDrawer
        isOpen={isProofOpen}
        onClose={() => setIsProofOpen(false)}
      />
    </div>
  );
}
