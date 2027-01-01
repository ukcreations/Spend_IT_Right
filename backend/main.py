"""FastAPI application for the Influencer Marketing Campaign Orchestrator."""

from __future__ import annotations

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from backend.orchestrator import generate_plan, load_validation_report, refine_plan
from backend.schemas import (
    CampaignPlanResponse,
    PlanGenerateRequest,
    PlanRefineRequest,
    PlanRefineResponse,
)

app = FastAPI(
    title="Influencer Campaign Orchestrator API",
    version="1.0.0",
    description="Multi-agent influencer planning, conflict resolution, and knapsack budget optimization.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check() -> dict[str, object]:
    """Liveness and readiness check."""
    return {
        "status": "ok",
        "service": "influencer-campaign-orchestrator",
    }


@app.get("/api/validation-summary")
def get_validation_summary() -> dict[str, object]:
    """Serve the model validation report from ml/validation_report.json."""
    try:
        return load_validation_report()
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail="validation_report.json not found") from exc


@app.post("/api/plan/generate", response_model=CampaignPlanResponse)
def api_generate_plan(request: PlanGenerateRequest) -> CampaignPlanResponse:
    """Parse a plain-English brief, run ML agents, resolve conflicts, and optimize budget."""
    try:
        return generate_plan(request)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/plan/refine", response_model=PlanRefineResponse)
def api_refine_plan(request: PlanRefineRequest) -> PlanRefineResponse:
    """Handle natural-language pushbacks on an existing campaign plan."""
    try:
        return refine_plan(request)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
