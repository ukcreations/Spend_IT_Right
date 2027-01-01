"""Unit and validation tests for ml/influencer_intel.py."""

import json
from pathlib import Path

import pandas as pd
import pytest

from ml.influencer_intel import (
    MODELS_DIR,
    VALIDATION_REPORT_PATH,
    _compute_causal_creator_features,
    _load_data,
    predict_creator_performance,
)


def test_model_artifacts_and_report_exist():
    expected_models = [
        "views_p10.joblib",
        "views_p50.joblib",
        "views_p90.joblib",
        "eng_p10.joblib",
        "eng_p50.joblib",
        "eng_p90.joblib",
        "feature_pipeline.joblib",
    ]
    for fname in expected_models:
        path = MODELS_DIR / fname
        assert path.exists() and path.stat().st_size > 0, f"Missing model artifact: {path}"

    assert VALIDATION_REPORT_PATH.exists() and VALIDATION_REPORT_PATH.stat().st_size > 0


def test_validation_report_four_checks():
    with open(VALIDATION_REPORT_PATH, "r", encoding="utf-8") as f:
        report = json.load(f)

    assert report["strict_pre_publish_only"] is True

    c1 = report["check_1_time_split_accuracy"]
    assert c1["n_test_posts"] >= 400
    for metric in ("mae", "rmse", "mape_pct"):
        assert metric in c1["views"]
        assert metric in c1["engagement_rate"]

    c2 = report["check_2_baseline_comparison"]
    assert "recent_5_post_avg" in c2["views"]
    assert "deterministic_heuristic" in c2["views"]
    assert isinstance(c2["honest_assessment"], str) and len(c2["honest_assessment"]) > 20

    c3 = report["check_3_confidence_calibration"]
    assert 0.0 <= c3["views_coverage_pct"] <= 100.0
    assert 0.0 <= c3["engagement_rate_coverage_pct"] <= 100.0

    c4 = report["check_4_plan_backtest"]
    assert c4["budget_inr"] == 1_000_000
    assert c4["model_picks"]["budget_spent_inr"] <= 1_000_000
    assert c4["most_followed_picks"]["budget_spent_inr"] <= 1_000_000
    assert c4["model_picks"]["real_test_views_total"] > 0


def test_predict_creator_performance_contract():
    res = predict_creator_performance("Creator_001", "Sunscreen for humid college commute")
    required_keys = {
        "p10",
        "p50",
        "p90",
        "lift_vs_usual",
        "sample_size",
        "confidence_note",
        "engagement_rate",
    }
    assert required_keys.issubset(res.keys())
    assert 0 <= res["p10"] <= res["p50"] <= res["p90"]
    assert 0 <= res["engagement_rate"]["p10"] <= res["engagement_rate"]["p50"] <= res["engagement_rate"]["p90"] <= 1.0
    assert res["sample_size"] > 0
    assert isinstance(res["confidence_note"], str) and len(res["confidence_note"]) > 0


def test_cutoff_date_filtering():
    early = predict_creator_performance("Creator_001", "Campus outfits", cutoff_date="2026-05-01")
    late = predict_creator_performance("Creator_001", "Campus outfits", cutoff_date="2026-10-31")
    assert early["sample_size"] < late["sample_size"]


def test_unknown_creator_raises():
    with pytest.raises(ValueError, match="Unknown creator_id"):
        predict_creator_performance("Creator_999", "Sunscreen review")


def test_strict_pre_publish_causality():
    posts, _, _ = _load_data()
    c1 = posts[posts["creator_id"] == "Creator_001"].sort_values("timestamp").reset_index(drop=True)
    full_feats = _compute_causal_creator_features(c1)
    # Truncate future posts after index 5 and verify features at index 5 are identical
    trunc_feats = _compute_causal_creator_features(c1.iloc[:6].copy())
    cols_to_check = [
        "views_med_3",
        "views_std_3",
        "views_med_5",
        "eng_med_5",
        "days_since_last_post",
        "posting_freq_per_week",
    ]
    for col in cols_to_check:
        assert full_feats.loc[5, col] == pytest.approx(trunc_feats.loc[5, col])
