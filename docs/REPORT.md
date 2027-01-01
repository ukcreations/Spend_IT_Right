# Spend It Right — Technical & Validation Report

**Event**: ENCODE 2027 × Live2.ai  
**System**: Multi-Agent Influencer Campaign Orchestrator & Budget Optimizer

---

## 1. Data Sources, Anonymization & Chronological Split

The dataset pipeline (`scripts/build_dataset.py`) unifies public YouTube channel/video metadata (`scripts/fetch_youtube.py`, YouTube Data API v3 or deterministic public-style fallback) and public Instagram influencer records (`scripts/load_instagram.py`, CSV/Parquet ingestion or deterministic fallback) into a single schema:

- **Scale & Composition**: **85 creators** (`65` YouTube, `20` Instagram) and **2,059 posts** evenly distributed across **5 niches** (`17` creators each in `College/Lifestyle`, `Finance`, `Fitness`, `Skincare/Beauty`, `Tech/Gadgets`).
- **Strict Anonymization**: Before any file is written to `data/processed/`, all real creator names, `@handles`, emails, and URLs are scrubbed from metadata, titles, descriptions, and tags. Creators are assigned opaque sequential IDs **`Creator_001` through `Creator_085`**. The local-only reverse mapping (`data/raw/mapping_DO_NOT_COMMIT.json`) is excluded via `.gitignore`.
- **70/30 Chronological Split (Zero Leakage)**: Each creator's posts are sorted ascending by `timestamp`. The earliest **70%** (`1,446` posts) form `split="train"` and the latest **30%** (`613` posts) form `split="test"`. Creator-level summary metrics (`train_median_views`, `train_mean_engagement_rate`) are computed strictly from `split="train"`. `follower_count` is explicitly flagged `recorded_at_fetch=True`.
- **`[Simulated]` Commercial Layer**: Creator rate cards (`estimated_price_inr`) and sample briefs in `data/processed/simulated_meta.json` are **`[Simulated]`**, computed as `round_to_500(tier_base_fee_inr + (train_median_views / 1000) * tier_cpm_inr)`.

---

## 2. Three-Agent Architecture & Conflict Resolution

A plain-English brief is parsed by `parse_goal()` (`backend/orchestrator.py`) into target audience, niches, inferred topics, avoid-topics, INR budget, and primary KPI (`views`, `engagement`, or `balanced`). Three specialized agents then evaluate up to 35 candidate creators:

1. **Trend Scout (`ml/trend_scout.py`)**: Vectorizes post text with TF-IDF, clusters topics via KMeans, and computes 4-week post momentum, acceleration, engagement velocity, and trajectory (`rising`, `peaking`, `stable`, `fading`).
2. **Influencer Intel (`ml/influencer_intel.py`)**: Predicts `p10`, `p50`, and `p90` for both post views and engagement rate using strictly pre-publish features up to `cutoff_date`.
3. **Campaign Auditor (`ml/campaign_auditor.py`)**: Combines an `IsolationForest` multivariate outlier detector, cohort z-scores, and post-level ratio/spike heuristics to assign `trust_status` (`verified`, `caution`, `suspicious`), alongside TF-IDF cosine brand-fit scoring and avoid-topic detection.

### Explicit Conflict Resolution Rules (`backend/orchestrator.py`)
When reach/trend signals disagree with trust or brand-safety signals, deterministic rules settle the conflict before optimization:
- **Rule 1 — Suspicious Integrity (`trust_status == "suspicious"`)**: **Excluded** from allocation regardless of high `p50` views or `rising` trend (`conflict_type="trust_vs_reach"`).
- **Rule 2 — Avoid-Topic Overlap (`"Avoid-topic conflicts detected"`)**: **Excluded** to protect brand safety (`conflict_type="brand_safety_avoid_topic"`).
- **Rule 3 — Caution Status (`trust_status == "caution"`)**: **Capped at 1 post** with a **25% risk discount** (`trust_multiplier = 0.75`) when strong views or positive trends are present (`conflict_type="caution_cap"`).
- **Rule 4 — Low Brand Fit (`brand_fit_score < 0.15` with strong reach/trend)**: **Capped at 1 post** with a **35% fit penalty** (`trust_multiplier = 0.65`, `conflict_type="low_brand_fit"`).
- **Rule 5 — Verified-Only Refinement**: Under strict safety mode (`verified_only=True`), any creator with `trust_status != "verified"` is excluded.

Eligible creators are then allocated via a **Marginal-ROI Knapsack Optimizer** that greedily selects `(creator, post_index)` pairs maximizing `marginal_value / unit_price` subject to `max_creators=10`, `max_posts_per_creator=3`, remaining INR budget, and diminishing returns `[1.0, 0.85, 0.72, 0.60, 0.50]`.

---

## 3. Influencer Intel ML Model

- **Model Family**: `GradientBoostingRegressor(loss='quantile')` trained separately for quantiles **`p10` (0.1)**, **`p50` (0.5)**, and **`p90` (0.9)** on both `views` and `engagement_rate` (6 models + `feature_pipeline.joblib`).
- **44 Strictly Pre-Publish Features** (`strict_pre_publish_only: true`):
  - **Text & Metadata**: `title_len`, `title_word_count`, `description_len`, `tag_count`, TF-IDF + `TruncatedSVD` topic embeddings.
  - **Calendar & Static Priors**: `day_of_week`, `is_weekend`, `hour_of_day`, `log_followers`, platform one-hot (`youtube`, `instagram`), niche one-hot (5 niches).
  - **Causal Rolling History (`shift(1)`)**: `prior_post_count`, `days_since_last_post`, rolling 3-, 5-, and 10-post medians and standard deviations of views and engagement rate—guaranteeing row $i$ only sees posts strictly prior to `timestamp_i`.

---

## 4. Validation Results (`ml/validation_report.json`)

All four validation checks are executed on the held-out 30% chronological test split (`613` test posts; `1,446` train posts, `1,361` train-fit posts after causal lag filtering).

### Check 1: Chronological Time-Split Accuracy
| Target | MAE | RMSE | MAPE (%) |
| :--- | ---: | ---: | ---: |
| **Views (`p50`)** | 20,083.62 | 57,176.00 | 52.48% |
| **Engagement Rate (`p50`)** | 0.0118 | 0.0139 | 19.80% |

### Check 2: Baseline Comparison & Tier Breakdown
| Model / Baseline | Views MAE | Views RMSE | Views MAPE | Eng. Rate MAE | Eng. Rate MAPE |
| :--- | ---: | ---: | ---: | ---: | ---: |
| **Quantile Model (`p50`)** | 20,083.62 | 57,176.00 | **52.48%** | **0.0118** | **19.80%** |
| **Recent 5-Post Avg** | 21,591.56 | 55,095.37 | 65.79% | 0.0119 | 20.56% |
| **Deterministic Heuristic** | **19,424.69** | **51,766.79** | 56.30% | 0.0119 | 20.83% |

**Views MAE by Follower Tier (Quantile `p50` vs. Recent 5-Post Avg)**:
- **Nano** (`n=54`): `1,819.99` vs. `1,977.38` (**beats baseline**)
- **Micro** (`n=430`): `8,759.60` vs. `9,505.58` (**beats baseline**)
- **Mid** (`n=100`): `47,515.91` vs. `55,310.71` (**beats baseline**)
- **Macro** (`n=29`): `127,405.48` vs. `121,047.50` (**trails baseline**)

**Honest Failures & Limits**:
1. **Macro Tier Underperformance**: On the `macro` tier (`n=29`), high-variance viral outliers inflate squared and absolute error, causing `p50` to trail `recent_5_post_avg` (`127,405.48` vs. `121,047.50` MAE) and inflating overall RMSE (`57,176.00` vs. `55,095.37`).
2. **Raw Views MAE vs. Heuristic**: While `p50` beats `deterministic_heuristic` on Views MAPE (`52.48%` vs. `56.30%`) and Engagement Rate MAE (`0.0118` vs. `0.0119`), `deterministic_heuristic` achieves a slightly lower raw Views MAE (`19,424.69` vs. `20,083.62`).

### Check 3: Confidence Interval Calibration (`p10`–`p90`)
- **Target Coverage**: `80.0%`
- **Views Coverage**: **`76.51%`** (`10.6%` below `p10`, `12.89%` above `p90`; median interval width: `27,216.39` views)
- **Engagement Rate Coverage**: **`79.77%`** (within `0.23` percentage points of the 80% target)

### Check 4: End-to-End Plan Backtest (`Sunscreen for college students, ₹10,00,000 budget`)
| Strategy | Creators Selected | Budget Spent | Real Test Views Total |
| :--- | ---: | ---: | ---: |
| **Model Picks (Quantile + Optimizer)** | 36 | ₹9,98,500 | **1,987,582.02** |
| **Most-Followed Picks (Naive Baseline)** | 13 | ₹9,98,500 | 1,813,490.82 |

- **Predicted Views Total (Model)**: `1,434,166.18` (conservative `p50` sum)
- **Real Test Views Lift vs. Most-Followed**: **`+9.6%`** (`model_outperforms_most_followed: true`) at identical ₹9,98,500 spend.
