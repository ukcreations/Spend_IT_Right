"""Tests for the FastAPI backend: Goal Parser, Conflict Resolution, Knapsack Optimizer, and Pushback."""

from __future__ import annotations

import json
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

from backend.main import app
from backend.orchestrator import normalize_creator_id, parse_goal

client = TestClient(app)


def test_health_and_cors() -> None:
    resp = client.get("/api/health", headers={"Origin": "http://localhost:3000"})
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"
    assert resp.headers.get("access-control-allow-origin") == "http://localhost:3000"


def test_validation_summary_matches_report() -> None:
    resp = client.get("/api/validation-summary")
    assert resp.status_code == 200
    data = resp.json()
    report_path = Path(__file__).resolve().parent.parent / "ml" / "validation_report.json"
    with open(report_path, "r", encoding="utf-8") as f:
        expected = json.load(f)
    assert data["model_type"] == expected["model_type"]
    assert data["check_4_plan_backtest"]["budget_inr"] == expected["check_4_plan_backtest"]["budget_inr"]


def test_goal_parser_deterministic(monkeypatch) -> None:
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    goal = parse_goal(
        "Launching a sunscreen for college students, ₹10,00,000 budget, avoid crypto and gambling"
    )
    assert goal.parser_mode == "deterministic"
    assert goal.budget_inr == 1_000_000
    assert "college students" in goal.target_audience.lower()
    assert "sunscreen" in goal.inferred_topics
    assert "Skincare/Beauty" in goal.target_niches
    assert "College/Lifestyle" in goal.target_niches
    assert "crypto" in goal.avoid_topics
    assert normalize_creator_id("Creator_05") == "Creator_005"


def test_generate_plan_end_to_end() -> None:
    resp = client.post(
        "/api/plan/generate",
        json={
            "prompt": "Launching a sunscreen for college students, ₹10,00,000 budget",
            "max_creators": 8,
            "max_posts_per_creator": 3,
        },
    )
    assert resp.status_code == 200
    plan = resp.json()

    totals = plan["totals"]
    assert totals["budget_inr"] == 1_000_000
    assert 0 < totals["budget_spent_inr"] <= 1_000_000
    assert totals["budget_remaining_inr"] == 1_000_000 - totals["budget_spent_inr"]
    assert totals["is_simulated_pricing"] is True
    assert "[Simulated]" in totals["pricing_disclaimer"]
    assert totals["expected_views_p10"] <= totals["expected_views_p50"] <= totals["expected_views_p90"]

    assert len(plan["selected_creators"]) >= 1
    for c in plan["selected_creators"]:
        assert c["is_simulated"] is True
        assert c["pricing_label"] == "[Simulated]"
        assert c["predicted_views_p10"] <= c["predicted_views_p50"] <= c["predicted_views_p90"]
        assert c["why_backed"]
        assert c["what_was_given_up"]
        assert c["what_could_prove_wrong"]
        if c["audit"]["trust_status"] == "caution":
            assert c["posts_count"] <= 1

    assert plan["explainability"]["why_backed"]
    assert plan["explainability"]["what_was_given_up"]
    assert plan["explainability"]["what_could_prove_wrong"]


def test_conflict_resolution_excludes_suspicious_creator() -> None:
    from backend import orchestrator

    orchestrator._AUDIT_CACHE.clear()

    def fake_audit(creator_id: str, brand_goal: str, avoid_topics=None):
        if creator_id == "Creator_002":
            return {
                "creator_id": creator_id,
                "trust_status": "suspicious",
                "anomaly_flags": ["2 recent post(s) had 6.2x median views with flat 0.05% comment ratio"],
                "brand_fit_score": 0.88,
                "fit_reason": "Niche 'College/Lifestyle' high alignment.",
                "metrics": {},
            }
        return {
            "creator_id": creator_id,
            "trust_status": "verified",
            "anomaly_flags": [],
            "brand_fit_score": 0.75,
            "fit_reason": "Verified creator.",
            "metrics": {},
        }

    with patch("backend.orchestrator.audit_creator", side_effect=fake_audit):
        resp = client.post(
            "/api/plan/generate",
            json={"prompt": "Launching a sunscreen for college students, ₹6,00,000 budget"},
        )
    orchestrator._AUDIT_CACHE.clear()

    assert resp.status_code == 200
    plan = resp.json()
    selected_ids = {c["creator_id"] for c in plan["selected_creators"]}
    assert "Creator_002" not in selected_ids

    excluded_map = {e["creator_id"]: e for e in plan["excluded_or_skipped"]}
    assert "Creator_002" in excluded_map
    assert excluded_map["Creator_002"]["trust_status"] == "suspicious"
    assert excluded_map["Creator_002"]["conflict_resolution_note"]

    conflict_ids = {c["creator_id"] for c in plan["conflicts_resolved"]}
    assert "Creator_002" in conflict_ids


def test_refine_plan_pushbacks() -> None:
    gen_resp = client.post(
        "/api/plan/generate",
        json={"prompt": "Launching a sunscreen for college students, ₹10,00,000 budget"},
    )
    assert gen_resp.status_code == 200
    base_plan = gen_resp.json()

    # 1. Budget cut pushback
    cut_resp = client.post(
        "/api/plan/refine",
        json={"previous_plan": base_plan, "pushback": "Cut the budget to ₹6,00,000"},
    )
    assert cut_resp.status_code == 200
    cut_data = cut_resp.json()
    assert cut_data["pushback_type"] == "budget_change"
    assert cut_data["diff"]["budget_after_inr"] == 600_000
    assert cut_data["updated_plan"]["totals"]["budget_spent_inr"] <= 600_000

    # 2. Why not Creator_05?
    why_resp = client.post(
        "/api/plan/refine",
        json={"previous_plan": base_plan, "pushback": "Why not Creator_05?"},
    )
    assert why_resp.status_code == 200
    why_data = why_resp.json()
    assert why_data["pushback_type"] == "why_not_creator"
    assert "Creator_005" in why_data["explanation"]

    # 3. Swap Creator_02 for someone safer
    swap_resp = client.post(
        "/api/plan/refine",
        json={"previous_plan": base_plan, "pushback": "Swap Creator_02 for someone safer"},
    )
    assert swap_resp.status_code == 200
    swap_data = swap_resp.json()
    assert swap_data["pushback_type"] == "swap_creator"
    updated_selected = swap_data["updated_plan"]["selected_creators"]
    assert all(c["creator_id"] != "Creator_002" for c in updated_selected)
    assert all(c["audit"]["trust_status"] == "verified" for c in updated_selected)
