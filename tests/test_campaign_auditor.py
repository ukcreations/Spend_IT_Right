"""Unit tests for the Campaign Auditor agent (ml/campaign_auditor.py)."""

from __future__ import annotations

import sys
from pathlib import Path

import pandas as pd
import pytest

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from ml.campaign_auditor import audit_creator

PROCESSED_DIR = ROOT_DIR / "data" / "processed"


def _make_synthetic_cohort(
    n_normal: int = 10,
    n_posts: int = 15,
) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Create a clean synthetic cohort of creators and posts for deterministic tests."""
    post_rows: list[dict] = []
    creator_rows: list[dict] = []
    base_ts = pd.Timestamp("2026-01-01T00:00:00Z")

    for i in range(1, n_normal + 1):
        cid = f"Creator_SYN_{i:03d}"
        creator_rows.append(
            {
                "creator_id": cid,
                "platform": "instagram",
                "niche": "Skincare/Beauty",
                "follower_count": 30000,
            }
        )
        for p in range(n_posts):
            views = 10000 + (p % 3) * 1200 + i * 100
            likes = int(views * 0.055)
            comments = int(views * 0.0055)
            post_rows.append(
                {
                    "post_id": f"{cid}_P{p}",
                    "creator_id": cid,
                    "platform": "instagram",
                    "niche": "Skincare/Beauty",
                    "timestamp": base_ts + pd.Timedelta(days=p * 5),
                    "title": f"Daily hydrating skincare sunscreen routine part {p}",
                    "description": "Gentle cleanser and SPF 50 sunscreen for daily wear.",
                    "tags": '["skincare", "sunscreen", "routine"]',
                    "views": views,
                    "likes": likes,
                    "comments": comments,
                    "follower_count": 30000,
                    "recorded_at_fetch": True,
                    "is_sponsored": False,
                    "split": "train" if p < 10 else "test",
                }
            )

    return pd.DataFrame(post_rows), pd.DataFrame(creator_rows)


def test_audit_creator_return_schema_on_real_data() -> None:
    result = audit_creator(
        "Creator_001",
        "affordable college campus outfits and lifestyle routine",
        avoid_topics=["crypto", "gambling"],
    )

    assert result["creator_id"] == "Creator_001"
    assert result["trust_status"] in {"verified", "caution", "suspicious"}
    assert isinstance(result["anomaly_flags"], list)
    assert isinstance(result["brand_fit_score"], float)
    assert 0.0 <= result["brand_fit_score"] <= 1.0
    assert isinstance(result["fit_reason"], str) and len(result["fit_reason"]) > 10
    assert "metrics" in result


def test_verified_healthy_creator() -> None:
    posts_df, creators_df = _make_synthetic_cohort()
    result = audit_creator(
        "Creator_SYN_001",
        "sunscreen skincare routine",
        avoid_topics=["betting"],
        posts_df=posts_df,
        creators_df=creators_df,
    )

    assert result["trust_status"] == "verified"
    assert result["anomaly_flags"] == []
    assert result["brand_fit_score"] > 0.3


def test_suspicious_view_spike_with_flat_comments() -> None:
    posts_df, creators_df = _make_synthetic_cohort()
    cid = "Creator_SYN_SPIKE"
    creators_df = pd.concat(
        [
            creators_df,
            pd.DataFrame(
                [
                    {
                        "creator_id": cid,
                        "platform": "instagram",
                        "niche": "Skincare/Beauty",
                        "follower_count": 30000,
                    }
                ]
            ),
        ],
        ignore_index=True,
    )

    base_ts = pd.Timestamp("2026-01-01T00:00:00Z")
    spike_rows: list[dict] = []
    for p in range(15):
        if p >= 12:
            # 3 recent posts with 6x views and <0.05% comment ratio
            views = 62000
            likes = 3200
            comments = 20
        else:
            views = 10000
            likes = 550
            comments = 55
        spike_rows.append(
            {
                "post_id": f"{cid}_P{p}",
                "creator_id": cid,
                "platform": "instagram",
                "niche": "Skincare/Beauty",
                "timestamp": base_ts + pd.Timedelta(days=p * 5),
                "title": "Skincare routine update",
                "description": "Serum and moisturizer review",
                "tags": '["skincare", "serum"]',
                "views": views,
                "likes": likes,
                "comments": comments,
                "follower_count": 30000,
                "recorded_at_fetch": True,
                "is_sponsored": False,
                "split": "train" if p < 10 else "test",
            }
        )

    posts_df = pd.concat([posts_df, pd.DataFrame(spike_rows)], ignore_index=True)
    result = audit_creator(
        cid,
        "skincare serum campaign",
        posts_df=posts_df,
        creators_df=creators_df,
    )

    assert result["trust_status"] == "suspicious"
    assert len(result["anomaly_flags"]) >= 1
    combined_flags = " ".join(result["anomaly_flags"]).lower()
    assert "median views" in combined_flags
    assert "comment ratio" in combined_flags


def test_caution_erratic_engagement_variance() -> None:
    posts_df, creators_df = _make_synthetic_cohort()
    cid = "Creator_SYN_ERRATIC"
    creators_df = pd.concat(
        [
            creators_df,
            pd.DataFrame(
                [
                    {
                        "creator_id": cid,
                        "platform": "youtube",
                        "niche": "Tech/Gadgets",
                        "follower_count": 40000,
                    }
                ]
            ),
        ],
        ignore_index=True,
    )

    base_ts = pd.Timestamp("2026-01-01T00:00:00Z")
    erratic_rows: list[dict] = []
    for p in range(15):
        views = 12000
        # Alternate wildly between 1.2% and 16% engagement
        if p % 2 == 0:
            likes = 120
            comments = 24
        else:
            likes = 1800
            comments = 120
        erratic_rows.append(
            {
                "post_id": f"{cid}_P{p}",
                "creator_id": cid,
                "platform": "youtube",
                "niche": "Tech/Gadgets",
                "timestamp": base_ts + pd.Timedelta(days=p * 5),
                "title": "Smartphone camera test",
                "description": "Budget phone comparison",
                "tags": '["tech", "smartphone"]',
                "views": views,
                "likes": likes,
                "comments": comments,
                "follower_count": 40000,
                "recorded_at_fetch": True,
                "is_sponsored": False,
                "split": "train" if p < 10 else "test",
            }
        )

    posts_df = pd.concat([posts_df, pd.DataFrame(erratic_rows)], ignore_index=True)
    result = audit_creator(
        cid,
        "smartphone tech launch",
        posts_df=posts_df,
        creators_df=creators_df,
    )

    assert result["trust_status"] in {"caution", "suspicious"}
    combined_flags = " ".join(result["anomaly_flags"]).lower()
    assert "erratic engagement variance" in combined_flags or "isolation forest" in combined_flags


def test_brand_fit_niche_separation_on_real_data() -> None:
    creators = pd.read_parquet(PROCESSED_DIR / "creators.parquet")
    skincare_cid = str(creators[creators["niche"] == "Skincare/Beauty"]["creator_id"].iloc[0])
    finance_cid = str(creators[creators["niche"] == "Finance"]["creator_id"].iloc[0])

    goal = "hydrating sunscreen and sweatproof skincare routine"
    skincare_res = audit_creator(skincare_cid, goal)
    finance_res = audit_creator(finance_cid, goal)

    assert skincare_res["brand_fit_score"] > finance_res["brand_fit_score"]
    assert "skincare" in skincare_res["fit_reason"].lower()


def test_brand_fit_avoid_topics_penalty() -> None:
    posts_df, creators_df = _make_synthetic_cohort()
    # Add an explicit avoid-topic mention to several posts of Creator_SYN_001
    mask = (posts_df["creator_id"] == "Creator_SYN_001") & (posts_df.index < 5)
    posts_df.loc[mask, "title"] = "Sponsored gambling app + skincare routine"
    posts_df.loc[mask, "tags"] = '["skincare", "gambling"]'

    no_avoid = audit_creator(
        "Creator_SYN_001",
        "skincare sunscreen routine",
        avoid_topics=None,
        posts_df=posts_df,
        creators_df=creators_df,
    )
    with_avoid = audit_creator(
        "Creator_SYN_001",
        "skincare sunscreen routine",
        avoid_topics=["gambling"],
        posts_df=posts_df,
        creators_df=creators_df,
    )

    assert with_avoid["brand_fit_score"] < no_avoid["brand_fit_score"]
    assert "gambling" in with_avoid["fit_reason"].lower()
    assert "conflict" in with_avoid["fit_reason"].lower()


def test_invalid_inputs_raise_value_error() -> None:
    with pytest.raises(ValueError, match="Unknown creator_id"):
        audit_creator("Creator_DOES_NOT_EXIST", "skincare routine")

    with pytest.raises(ValueError, match="brand_goal"):
        audit_creator("Creator_001", "   ")
