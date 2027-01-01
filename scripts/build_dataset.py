"""End-to-end data ingestion, anonymization, time-split, and simulation pipeline."""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import pandas as pd

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from scripts.fetch_youtube import fetch_youtube_data
from scripts.load_instagram import load_instagram_data
from scripts.schema import NICHES, anonymize_dataset, apply_time_split

TIER_BASE_FEE_INR: dict[str, int] = {
    "nano": 3_500,
    "micro": 12_000,
    "mid": 35_000,
    "macro": 85_000,
}

TIER_CPM_INR: dict[str, float] = {
    "nano": 180.0,
    "micro": 220.0,
    "mid": 260.0,
    "macro": 300.0,
}


def compute_train_only_creator_stats(creators_df: pd.DataFrame, posts_df: pd.DataFrame) -> pd.DataFrame:
    """Compute creator-level engagement metrics strictly from split=='train' posts."""
    train_posts = posts_df[posts_df["split"] == "train"].copy()
    test_posts = posts_df[posts_df["split"] == "test"].copy()

    train_posts["engagement_rate"] = (
        (train_posts["likes"] + train_posts["comments"]) / train_posts["views"].clip(lower=1)
    )

    train_agg = (
        train_posts.groupby("creator_id", as_index=False)
        .agg(
            train_post_count=("post_id", "count"),
            train_median_views=("views", "median"),
            train_mean_views=("views", "mean"),
            train_mean_likes=("likes", "mean"),
            train_mean_comments=("comments", "mean"),
            train_mean_engagement_rate=("engagement_rate", "mean"),
            train_sponsored_ratio=("is_sponsored", "mean"),
            train_first_post_at=("timestamp", "min"),
            train_last_post_at=("timestamp", "max"),
        )
    )

    test_agg = (
        test_posts.groupby("creator_id", as_index=False)
        .agg(
            test_post_count=("post_id", "count"),
            test_first_post_at=("timestamp", "min"),
            test_last_post_at=("timestamp", "max"),
        )
    )

    merged = creators_df.merge(train_agg, on="creator_id", how="left").merge(test_agg, on="creator_id", how="left")
    merged["train_post_count"] = merged["train_post_count"].fillna(0).astype(int)
    merged["test_post_count"] = merged["test_post_count"].fillna(0).astype(int)
    merged["train_median_views"] = merged["train_median_views"].fillna(0.0).round(2)
    merged["train_mean_views"] = merged["train_mean_views"].fillna(0.0).round(2)
    merged["train_mean_likes"] = merged["train_mean_likes"].fillna(0.0).round(2)
    merged["train_mean_comments"] = merged["train_mean_comments"].fillna(0.0).round(2)
    merged["train_mean_engagement_rate"] = merged["train_mean_engagement_rate"].fillna(0.0).round(6)
    merged["train_sponsored_ratio"] = merged["train_sponsored_ratio"].fillna(0.0).round(4)
    return merged


def build_simulated_meta(creators_df: pd.DataFrame) -> dict[str, Any]:
    """Generate [Simulated] creator pricing and 5 realistic sample brand briefs."""
    creator_pricing: list[dict[str, Any]] = []
    for row in creators_df.itertuples(index=False):
        tier = str(row.follower_tier)
        median_views = float(row.train_median_views)
        base_fee = TIER_BASE_FEE_INR.get(tier, 12_000)
        cpm = TIER_CPM_INR.get(tier, 220.0)

        # Transparent deterministic formula from train_median_views + follower_tier
        raw_price = base_fee + (median_views / 1000.0) * cpm
        # Round to nearest 500 INR for realistic rate-card quotes
        estimated_price_inr = int(round(raw_price / 500.0) * 500)

        creator_pricing.append(
            {
                "creator_id": row.creator_id,
                "platform": row.platform,
                "niche": row.niche,
                "follower_tier": tier,
                "follower_count": int(row.follower_count),
                "recorded_at_fetch": True,
                "train_median_views": median_views,
                "estimated_price_inr": estimated_price_inr,
                "pricing_label": "[Simulated]",
                "deliverable": "1x Dedicated Video/Reel + Story Link" if row.platform == "youtube" else "1x Reel + 2x Stories",
            }
        )

    brand_briefs: list[dict[str, Any]] = [
        {
            "brief_id": "BRIEF_001",
            "title": "Sunscreen for college students, ₹10,00,000 budget",
            "brand_category": "Skincare/Beauty",
            "target_niches": ["Skincare/Beauty", "College/Lifestyle"],
            "target_audience": "Indian college students (18-24) commuting in humid/sunny weather",
            "budget_inr": 1_000_000,
            "campaign_goal": "High reach + authentic SPF efficacy demos with student-friendly pricing",
            "preferred_platforms": ["youtube", "instagram"],
            "min_engagement_rate": 0.035,
            "label": "[Simulated]",
        },
        {
            "brief_id": "BRIEF_002",
            "title": "Budget TWS Earbuds Launch for Coders & Students, ₹7,50,000 budget",
            "brand_category": "Tech/Gadgets",
            "target_niches": ["Tech/Gadgets", "College/Lifestyle"],
            "target_audience": "Engineering students and young professionals buying under ₹2,000",
            "budget_inr": 750_000,
            "campaign_goal": "Detailed mic/ANC tests and desk-setup integration",
            "preferred_platforms": ["youtube", "instagram"],
            "min_engagement_rate": 0.03,
            "label": "[Simulated]",
        },
        {
            "brief_id": "BRIEF_003",
            "title": "Plant Protein Sachet Trial Pack, ₹6,00,000 budget",
            "brand_category": "Fitness",
            "target_niches": ["Fitness", "College/Lifestyle"],
            "target_audience": "Hostel and home-workout beginners seeking affordable daily protein",
            "budget_inr": 600_000,
            "campaign_goal": "Recipe/shake integrations and macro breakdowns",
            "preferred_platforms": ["instagram", "youtube"],
            "min_engagement_rate": 0.04,
            "label": "[Simulated]",
        },
        {
            "brief_id": "BRIEF_004",
            "title": "Zero-Fee Student UPI & Savings App, ₹12,00,000 budget",
            "brand_category": "Finance",
            "target_niches": ["Finance", "College/Lifestyle"],
            "target_audience": "First-time earners, interns, and college students managing monthly stipends",
            "budget_inr": 1_200_000,
            "campaign_goal": "Trust-first educational explainers with high comment-to-view engagement",
            "preferred_platforms": ["youtube", "instagram"],
            "min_engagement_rate": 0.035,
            "label": "[Simulated]",
        },
        {
            "brief_id": "BRIEF_005",
            "title": "Ergonomic Hostel Desk Lamp & Organizer Kit, ₹4,50,000 budget",
            "brand_category": "College/Lifestyle",
            "target_niches": ["College/Lifestyle", "Tech/Gadgets"],
            "target_audience": "Dorm and PG students setting up study spaces",
            "budget_inr": 450_000,
            "campaign_goal": "Room makeover reels and day-in-the-life product placement",
            "preferred_platforms": ["instagram", "youtube"],
            "min_engagement_rate": 0.04,
            "label": "[Simulated]",
        },
    ]

    return {
        "disclaimer": "[Simulated] All creator pricing and brand briefs are simulated for hackathon modeling only.",
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "pricing_formula": {
            "description": "estimated_price_inr = round_to_500(tier_base_fee_inr + (train_median_views / 1000) * tier_cpm_inr)",
            "tier_base_fee_inr": TIER_BASE_FEE_INR,
            "tier_cpm_inr": TIER_CPM_INR,
            "uses_only_train_split": True,
        },
        "creator_pricing": creator_pricing,
        "brand_briefs": brand_briefs,
    }


def build_data_sources_md(creators_df: pd.DataFrame, posts_df: pd.DataFrame) -> str:
    """Create DATA_SOURCES.md documenting provenance, anonymization, and split rules."""
    n_creators = len(creators_df)
    n_posts = len(posts_df)
    n_train = int((posts_df["split"] == "train").sum())
    n_test = int((posts_df["split"] == "test").sum())
    platforms = creators_df["platform"].value_counts().to_dict()
    niches = creators_df["niche"].value_counts().to_dict()

    return f"""# Data Sources & Pipeline Methodology

> **Project**: ENCODE 2027 — "Spend It Right" Creator Campaign Optimization  
> **Generated (UTC)**: `{datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")}Z`

## 1. Data Sources
1. **YouTube Data API v3 (`scripts/fetch_youtube.py`)**
   - Uses `YOUTUBE_API_KEY` from `.env` when present to fetch public channel statistics and recent video metadata (`publishedAt`, `title`, `description`, `tags`, `views`, `likes`, `comments`, `subscriber_count_at_fetch`).
   - When `YOUTUBE_API_KEY` is not configured, falls back to a deterministic, public-style sample generator across 5 niches (`{", ".join(NICHES)}`).
2. **Public Instagram Influencer Dataset (`scripts/load_instagram.py`)**
   - Supports ingesting a public Kaggle/HuggingFace CSV or Parquet file (`INSTAGRAM_DATASET_PATH` or `data/raw/instagram_public.csv|.parquet`) and normalizes it into the exact same unified schema.
   - Falls back to a deterministic sample generator when no local file is provided.

### Current Build Summary
- **Total Creators**: `{n_creators}` ({platforms})
- **Total Posts**: `{n_posts}` (`train`: `{n_train}`, `test`: `{n_test}`)
- **Niche Breakdown**: `{niches}`

## 2. Strict Anonymization & Ethics
- All real creator names, handles (`@username`), emails, and channel/profile URLs are stripped before writing to `data/processed/`.
- Creators are assigned opaque sequential IDs: `Creator_001` through `Creator_{n_creators:03d}`.
- Post titles, descriptions, and tags are scrubbed for accidental `@handle`, email, and URL patterns.
- The local-only reverse mapping is stored in `data/raw/mapping_DO_NOT_COMMIT.json` and excluded via `.gitignore`.

## 3. Strict Chronological Time-Split (No Data Leakage)
- Each creator's posts are sorted chronologically by `timestamp` ascending.
- The earliest **70%** of each creator's posts are labeled `split="train"` and the latest **30%** are labeled `split="test"`.
- Creator-level summary metrics in `creators.parquet` (`train_median_views`, `train_mean_engagement_rate`, etc.) are computed **strictly from `split="train"` posts**.
- `follower_count` is explicitly flagged with `recorded_at_fetch=True` to document that subscriber/follower counts reflect fetch-time snapshots rather than historical post-time counts.

## 4. `[Simulated]` Commercial Layer (`simulated_meta.json`)
- All creator rate cards (`estimated_price_inr`) and brand briefs are **`[Simulated]`**.
- Pricing is transparently derived from `train_median_views` and `follower_tier` using:
  `round_to_500(tier_base_fee_inr + (train_median_views / 1000) * tier_cpm_inr)`.
- Includes 5 sample brand briefs, including `"Sunscreen for college students, ₹10,00,000 budget"`.
"""


def run_pipeline(
    output_dir: Path = ROOT_DIR / "data" / "processed",
    mapping_path: Path = ROOT_DIR / "data" / "raw" / "mapping_DO_NOT_COMMIT.json",
    use_fallback: bool = False,
) -> dict[str, Path]:
    """Execute the full ingestion -> anonymization -> time-split -> export pipeline."""
    yt_creators, yt_posts = fetch_youtube_data(use_fallback=use_fallback)
    ig_creators, ig_posts = load_instagram_data()

    all_creators_raw = yt_creators + ig_creators
    all_posts_raw = yt_posts + ig_posts

    creators_df, posts_df, _ = anonymize_dataset(
        creators_raw=all_creators_raw,
        posts_raw=all_posts_raw,
        mapping_path=mapping_path,
    )
    posts_df = apply_time_split(posts_df, train_ratio=0.70)
    creators_df = compute_train_only_creator_stats(creators_df, posts_df)

    output_dir.mkdir(parents=True, exist_ok=True)
    creators_path = output_dir / "creators.parquet"
    posts_path = output_dir / "posts.parquet"
    sim_meta_path = output_dir / "simulated_meta.json"
    docs_path = output_dir / "DATA_SOURCES.md"

    creators_df.to_parquet(creators_path, index=False)
    posts_df.to_parquet(posts_path, index=False)

    sim_meta = build_simulated_meta(creators_df)
    with sim_meta_path.open("w", encoding="utf-8") as f:
        json.dump(sim_meta, f, indent=2, ensure_ascii=False)

    docs_path.write_text(build_data_sources_md(creators_df, posts_df), encoding="utf-8")

    return {
        "creators": creators_path,
        "posts": posts_path,
        "simulated_meta": sim_meta_path,
        "data_sources": docs_path,
        "mapping": mapping_path,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Build ENCODE 2027 anonymized creator dataset.")
    parser.add_argument("--fallback", action="store_true", help="Force deterministic fallback datasets.")
    args = parser.parse_args()

    outputs = run_pipeline(use_fallback=args.fallback)
    for key, path in outputs.items():
        print(f"Generated {key}: {path}")


if __name__ == "__main__":
    main()
