"""Unit and integration tests for ml/trend_scout.py."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import pandas as pd
import pytest

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from ml.trend_scout import VALID_TRAJECTORIES, get_trending_topics

POSTS_PATH = ROOT_DIR / "data" / "processed" / "posts.parquet"


def _make_synthetic_posts(
    weekly_counts: list[int],
    weekly_likes: list[int],
    *,
    topic_title: str = "Sunscreen SPF review for humid weather",
    topic_tags: list[str] | None = None,
    niche: str = "Skincare/Beauty",
    cutoff: str = "2026-10-31T12:00:00+00:00",
    creator_prefix: str = "Creator_900",
) -> pd.DataFrame:
    """Create a synthetic posts DataFrame with exact weekly counts backward from cutoff.

    weekly_counts[0] is the most recent week [0, 7) days before cutoff,
    weekly_counts[1] is [7, 14) days before cutoff, etc.
    """
    cutoff_ts = pd.Timestamp(cutoff)
    tags_json = json.dumps(topic_tags or ["sunscreen", "spf", "skincare"])
    rows: list[dict] = []
    idx = 0
    for week_ago, (count, likes) in enumerate(zip(weekly_counts, weekly_likes)):
        for i in range(count):
            ts = cutoff_ts - pd.Timedelta(days=week_ago * 7 + 1, hours=i)
            rows.append(
                {
                    "post_id": f"{creator_prefix}_P{idx:04d}",
                    "creator_id": creator_prefix,
                    "platform": "instagram",
                    "niche": niche,
                    "timestamp": ts,
                    "title": topic_title,
                    "description": f"{topic_title}. Honest efficacy test.",
                    "tags": tags_json,
                    "views": 10000,
                    "likes": likes,
                    "comments": max(10, likes // 10),
                    "follower_count": 50000,
                    "recorded_at_fetch": True,
                    "is_sponsored": False,
                    "split": "train",
                }
            )
            idx += 1
    return pd.DataFrame(rows)


def test_get_trending_topics_real_dataset_default_cutoff() -> None:
    """Verify get_trending_topics runs on posts.parquet using only train split by default."""
    posts = pd.read_parquet(POSTS_PATH)
    train_posts = posts[posts["split"] == "train"]
    expected_cutoff = pd.to_datetime(train_posts["timestamp"], utc=True).max()

    result = get_trending_topics(["sunscreen", "spf", "skincare"])

    assert result["total_posts_analyzed"] == len(train_posts)
    assert pd.Timestamp(result["cutoff_date"]) == expected_cutoff
    assert result["target_keywords"] == ["sunscreen", "spf", "skincare"]
    assert len(result["matched_topics"]) > 0
    assert len(result["top_trending_topics"]) > 0

    for topic in result["matched_topics"] + result["top_trending_topics"]:
        assert topic["trajectory"] in VALID_TRAJECTORIES
        assert isinstance(topic["growth_rate_pct"], float)
        assert 0.0 <= topic["trend_confidence"] <= 1.0
        assert isinstance(topic["momentum_4w"], float)
        assert isinstance(topic["acceleration"], float)
        assert isinstance(topic["engagement_velocity"], float)
        assert topic["post_count"] > 0
        assert len(topic["keywords"]) > 0


def test_get_trending_topics_accepts_string_keywords_and_date_cutoff() -> None:
    """Verify string target_keywords and date-only cutoff_date filtering."""
    result = get_trending_topics("earbuds, anc, keyboard", cutoff_date="2026-09-30")

    assert result["target_keywords"] == ["earbuds", "anc", "keyboard"]
    assert result["cutoff_date"].startswith("2026-09-30T23:59:59")
    assert result["total_posts_analyzed"] > 0
    assert len(result["matched_topics"]) > 0


def test_no_future_leakage_beyond_cutoff_date() -> None:
    """Posts after cutoff_date must have zero effect on forecasts at cutoff_date."""
    base_df = _make_synthetic_posts(
        weekly_counts=[2, 2, 2, 2, 2, 2, 2, 2],
        weekly_likes=[400] * 8,
        cutoff="2026-10-01T12:00:00+00:00",
    )
    future_df = pd.DataFrame(
        [
            {
                "post_id": f"FUTURE_{i}",
                "creator_id": "Creator_999",
                "platform": "youtube",
                "niche": "Skincare/Beauty",
                "timestamp": pd.Timestamp("2026-10-15T12:00:00+00:00") + pd.Timedelta(hours=i),
                "title": "Viral future sunscreen explosion",
                "description": "Future post that must be ignored before cutoff",
                "tags": json.dumps(["sunscreen", "viral"]),
                "views": 9999999,
                "likes": 999999,
                "comments": 50000,
                "follower_count": 1000000,
                "recorded_at_fetch": True,
                "is_sponsored": False,
                "split": "test",
            }
            for i in range(25)
        ]
    )
    combined = pd.concat([base_df, future_df], ignore_index=True)

    res_base = get_trending_topics("sunscreen", cutoff_date="2026-10-01", posts_df=base_df)
    res_combined = get_trending_topics("sunscreen", cutoff_date="2026-10-01", posts_df=combined)

    assert res_base["total_posts_analyzed"] == res_combined["total_posts_analyzed"] == len(base_df)
    assert res_base["matched_topics"][0]["growth_rate_pct"] == res_combined["matched_topics"][0]["growth_rate_pct"]
    assert res_base["matched_topics"][0]["trajectory"] == res_combined["matched_topics"][0]["trajectory"]


@pytest.mark.parametrize(
    ("weekly_counts", "weekly_likes", "expected_trajectory"),
    [
        # Rising: accelerating volume and rising engagement
        ([10, 6, 3, 2, 1, 1, 1, 1], [900, 800, 600, 500, 300, 300, 300, 300], "rising"),
        # Peaking: huge recent 4w vs prior 4w, but sharp drop in most recent 2w vs prior 2w
        ([1, 1, 8, 8, 1, 1, 1, 1], [500, 500, 700, 700, 400, 400, 400, 400], "peaking"),
        # Stable: flat volume and engagement across 8 weeks
        ([3, 3, 3, 3, 3, 3, 3, 3], [500, 500, 500, 500, 500, 500, 500, 500], "stable"),
        # Fading: sharp decline in recent 4 weeks vs prior 4 weeks
        ([1, 1, 1, 1, 6, 6, 6, 6], [200, 200, 200, 200, 800, 800, 800, 800], "fading"),
    ],
)
def test_trajectory_classification_states(
    weekly_counts: list[int],
    weekly_likes: list[int],
    expected_trajectory: str,
) -> None:
    """Verify rising, peaking, stable, and fading classifications on controlled time series."""
    topic_df = _make_synthetic_posts(
        weekly_counts=weekly_counts,
        weekly_likes=weekly_likes,
        topic_title="Plant protein hostel shake recipe",
        topic_tags=["protein", "fitness", "hostel"],
        niche="Fitness",
    )
    # Add a neutral background topic so share-adjusted momentum & clustering have >1 topic
    bg_df = _make_synthetic_posts(
        weekly_counts=[3] * 8,
        weekly_likes=[500] * 8,
        topic_title="Student UPI savings budget tracker",
        topic_tags=["upi", "finance", "savings"],
        niche="Finance",
        creator_prefix="Creator_901",
    )
    df = pd.concat([topic_df, bg_df], ignore_index=True)

    result = get_trending_topics(["protein", "hostel"], cutoff_date="2026-10-31", posts_df=df)
    matched = result["matched_topics"][0]
    assert matched["trajectory"] == expected_trajectory


def test_edge_cases_empty_keywords_and_early_cutoff() -> None:
    """Verify graceful handling of empty keywords, early cutoff, and invalid dates."""
    small_df = _make_synthetic_posts([2, 2, 2, 2], [400, 400, 400, 400])

    empty_kw_res = get_trending_topics([], cutoff_date="2026-10-31", posts_df=small_df)
    assert empty_kw_res["matched_topics"] == []
    assert len(empty_kw_res["top_trending_topics"]) >= 1

    early_res = get_trending_topics("sunscreen", cutoff_date="2020-01-01", posts_df=small_df)
    assert early_res["total_posts_analyzed"] == 0
    assert early_res["matched_topics"] == []
    assert early_res["top_trending_topics"] == []

    with pytest.raises(ValueError):
        get_trending_topics("sunscreen", cutoff_date="not-a-date", posts_df=small_df)
