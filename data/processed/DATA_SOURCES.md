# Data Sources & Pipeline Methodology

> **Project**: ENCODE 2027 — "Spend It Right" Creator Campaign Optimization  
> **Generated (UTC)**: `2027-01-01 11:05:23Z`

## 1. Data Sources
1. **YouTube Data API v3 (`scripts/fetch_youtube.py`)**
   - Uses `YOUTUBE_API_KEY` from `.env` when present to fetch public channel statistics and recent video metadata (`publishedAt`, `title`, `description`, `tags`, `views`, `likes`, `comments`, `subscriber_count_at_fetch`).
   - When `YOUTUBE_API_KEY` is not configured, falls back to a deterministic, public-style sample generator across 5 niches (`Skincare/Beauty, Tech/Gadgets, Fitness, College/Lifestyle, Finance`).
2. **Public Instagram Influencer Dataset (`scripts/load_instagram.py`)**
   - Supports ingesting a public Kaggle/HuggingFace CSV or Parquet file (`INSTAGRAM_DATASET_PATH` or `data/raw/instagram_public.csv|.parquet`) and normalizes it into the exact same unified schema.
   - Falls back to a deterministic sample generator when no local file is provided.

### Current Build Summary
- **Total Creators**: `80` ({'youtube': 60, 'instagram': 20})
- **Total Posts**: `1516` (`train`: `1046`, `test`: `470`)
- **Niche Breakdown**: `{'College/Lifestyle': 16, 'Finance': 16, 'Fitness': 16, 'Skincare/Beauty': 16, 'Tech/Gadgets': 16}`

## 2. Strict Anonymization & Ethics
- All real creator names, handles (`@username`), emails, and channel/profile URLs are stripped before writing to `data/processed/`.
- Creators are assigned opaque sequential IDs: `Creator_001` through `Creator_080`.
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
