"use client";

import { AlertCircle, FileCheck2, RotateCcw } from "lucide-react";
import { useCallback, useState } from "react";
import { CanvasSkeleton } from "@/components/CanvasSkeleton";
import { DecisionCanvas } from "@/components/DecisionCanvas";
import { GoalEntryHero } from "@/components/GoalEntryHero";
import { InteractiveLandingStage } from "@/components/InteractiveLandingStage";
import { ModelProofDrawer } from "@/components/ModelProofDrawer";
import { PlanDiffBanner, PushbackBar } from "@/components/PushbackBar";
import { ApiError, generatePlan, refinePlan } from "@/lib/api";
import type { CampaignPlanResponse, PlanRefineResponse } from "@/lib/types";

export default function HomePage() {
  const [prompt, setPrompt] = useState("");
  const [plan, setPlan] = useState<CampaignPlanResponse | null>(null);
  const [refineResult, setRefineResult] = useState<PlanRefineResponse | null>(
    null
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedRequest, setLastFailedRequest] = useState<{
    type: "generate" | "pushback";
    text: string;
  } | null>(null);
  const [isProofOpen, setIsProofOpen] = useState(false);

  const handleGenerate = useCallback(async (promptText: string) => {
    setIsGenerating(true);
    setError(null);
    setLastFailedRequest(null);
    setRefineResult(null);

    try {
      const result = await generatePlan({ prompt: promptText });
      setPlan(result);
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : "Unable to generate a campaign plan right now.";
      setError(message);
      setLastFailedRequest({ type: "generate", text: promptText });
    } finally {
      setIsGenerating(false);
    }
  }, []);

  const handlePushback = useCallback(
    async (pushbackText: string) => {
      if (!plan) return;
      setIsRefining(true);
      setError(null);
      setLastFailedRequest(null);

      try {
        const result = await refinePlan({
          previous_plan: plan,
          pushback: pushbackText,
        });
        setPlan(result.updated_plan);
        setRefineResult(result);
      } catch (err) {
        const message =
          err instanceof ApiError
            ? err.message
            : "Unable to refine the plan right now.";
        setError(message);
        setLastFailedRequest({ type: "pushback", text: pushbackText });
      } finally {
        setIsRefining(false);
      }
    },
    [plan]
  );

  function handleRetry() {
    if (!lastFailedRequest) return;
    if (lastFailedRequest.type === "generate") {
      handleGenerate(lastFailedRequest.text);
    } else {
      handlePushback(lastFailedRequest.text);
    }
  }

  function handleReset() {
    setPlan(null);
    setRefineResult(null);
    setError(null);
    setLastFailedRequest(null);
    setPrompt("");
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Editorial Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/90 backdrop-blur-md">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono text-base font-bold tracking-tight text-[var(--text-primary)]">
              en_core
            </span>
            <span className="hidden sm:inline text-sm text-[var(--text-muted)]">
              Campaign Decision Co-pilot
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {plan && (
              <button
                type="button"
                onClick={handleReset}
                className="interactive-surface inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3 py-1.5 rounded-[var(--radius-control)] bg-transparent hover:bg-[var(--bg-subtle)] text-sm font-medium text-[var(--text-secondary)] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>New Brief</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsProofOpen(true)}
              className="interactive-surface inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3.5 py-1.5 rounded-[var(--radius-control)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-sm font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              <FileCheck2
                className="w-4 h-4 text-[var(--accent-primary)]"
                aria-hidden="true"
              />
              <span>Model Proof</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 mx-auto w-full max-w-5xl px-4 sm:px-6">
        {/* Interactive Field Landing (when no plan) / Compact Goal Bar (when plan exists) */}
        {!plan && !isGenerating ? (
          <div className="py-6 sm:py-8">
            <InteractiveLandingStage
              prompt={prompt}
              onPromptChange={setPrompt}
              onSubmit={handleGenerate}
              onOpenProof={() => setIsProofOpen(true)}
              isLoading={isGenerating || isRefining}
            />
          </div>
        ) : (
          <GoalEntryHero
            prompt={prompt}
            onPromptChange={setPrompt}
            onSubmit={handleGenerate}
            isLoading={isGenerating || isRefining}
            compact={Boolean(plan)}
          />
        )}

        {/* Error Recovery Banner */}
        {error && (
          <div
            role="alert"
            className="mb-6 rounded-[var(--radius-card)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 text-[var(--status-danger-fg)]">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-sm">
                <p className="font-semibold">Planning request could not complete</p>
                <p className="mt-0.5 opacity-90">{error}</p>
              </div>
            </div>
            {lastFailedRequest && (
              <button
                type="button"
                onClick={handleRetry}
                className="interactive-surface min-h-[44px] px-4 py-2 rounded-[var(--radius-control)] bg-[var(--bg-surface)] border border-[var(--status-danger-border)] text-sm font-semibold text-[var(--status-danger-fg)] hover:bg-[#fee2e2] cursor-pointer shrink-0 self-start sm:self-center"
              >
                Retry
              </button>
            )}
          </div>
        )}

        {/* Loading Skeleton */}
        {isGenerating && <CanvasSkeleton />}

        {/* Before/After Diff Banner after Pushback */}
        {!isGenerating && refineResult && (
          <PlanDiffBanner
            refineResult={refineResult}
            onDismiss={() => setRefineResult(null)}
          />
        )}

        {/* Unified Decision Canvas */}
        {!isGenerating && plan && <DecisionCanvas plan={plan} />}
      </main>

      {/* Persistent Interactive Pushback Bar */}
      {plan && !isGenerating && (
        <PushbackBar onPushback={handlePushback} isRefining={isRefining} />
      )}

      {/* Model Proof Drawer */}
      <ModelProofDrawer
        isOpen={isProofOpen}
        onClose={() => setIsProofOpen(false)}
      />
    </div>
  );
}
