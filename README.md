# Spend It Right — Creator Campaign Decision Co-Pilot

> **ENCODE 2027 × Live2.ai** | Multi-Agent Influencer Marketing Orchestrator & Budget Optimizer

**Spend It Right** turns an unstructured campaign brief (e.g., *"Launching a sunscreen for college students, ₹10,00,000 budget"*) into a defensible, conflict-resolved creator allocation plan. Instead of picking influencers by raw follower count, it combines three specialized ML agents—**Trend Scout**, **Influencer Intel**, and **Campaign Auditor**—with explicit **Conflict Resolution** rules and a **Marginal-ROI Knapsack Optimizer**, surfaced inside an interactive Next.js Decision Co-Pilot UI.

---

## System Architecture

```mermaid
flowchart LR
    U["Marketing Manager Brief"] --> GP["Goal Parser\n(Deterministic + Optional LLM)"]
    GP --> TS["Trend Scout\n(TF-IDF + KMeans + 4w Momentum)"]
    GP --> II["Influencer Intel\n(44-Feature Quantile GBR p10/p50/p90)"]
    GP --> CA["Campaign Auditor\n(Isolation Forest + Brand Fit)"]

    TS --> CR["Conflict Resolver\n(Trust vs. Reach & Brand Safety)"]
    II --> CR
    CA --> CR

    CR --> KO["Marginal-ROI Knapsack Optimizer\n(Diminishing Returns + Budget Cap)"]
    KO --> UI["Decision Co-Pilot UI\n(Plan Canvas, Pushbacks, Model Proof)"]
    UI -- "Natural-Language Pushbacks\n(Cut budget / Why not Creator_022?)" --> GP
```

### Core Capabilities
- **Goal Parser** (`backend/orchestrator.py`): Extracts target audience, niches, inferred topics, avoid-topics, INR budget (supporting lakhs/crores/commas), and primary KPI (`views`, `engagement`, or `balanced`).
- **3 Specialized ML Agents** (`ml/`):
  - **Trend Scout** (`ml/trend_scout.py`): Clusters posts via TF-IDF + KMeans and computes 4-week momentum, acceleration, and trajectory (`rising`, `peaking`, `stable`, `fading`).
  - **Influencer Intel** (`ml/influencer_intel.py`): Trains `GradientBoostingRegressor(loss='quantile')` models (`p10`, `p50`, `p90`) on 44 strictly pre-publish causal features to predict post views and engagement rate with calibrated 80% prediction intervals.
  - **Campaign Auditor** (`ml/campaign_auditor.py`): Flags suspicious engagement patterns using `IsolationForest` + cohort z-scores + spike/ratio heuristics, and scores brand fit via TF-IDF cosine similarity and avoid-topic checks.
- **Conflict Resolution & Knapsack Optimization** (`backend/orchestrator.py`): Automatically excludes `suspicious` or avoid-topic creators even when predicted reach is high, caps `caution` or low-fit creators at 1 post with a risk/fit discount, and allocates budget greedily by marginal ROI per rupee with diminishing returns (`[1.0, 0.85, 0.72, 0.60, 0.50]`).
- **Interactive Co-Pilot UI** (`frontend/`): Displays `[Simulated Pricing]`, p10–p90 prediction bands, resolved conflicts, excluded creators, model validation proof, and live natural-language pushbacks (`/api/plan/refine`).

---

## Exact Reproduction Steps

### 1. Backend & ML Environment
```bash
pip install -r requirements.txt
```

### 2. Build the Anonymized Dataset & `[Simulated]` Commercial Layer
Generates `data/processed/posts.parquet`, `data/processed/creators.parquet`, `data/processed/simulated_meta.json`, and `data/processed/DATA_SOURCES.md` (85 creators, 2,059 posts, 70/30 chronological split):
```bash
python scripts/build_dataset.py
```

### 3. Train & Validate Influencer Intel Models
Trains the 6 quantile models (`views_p10/p50/p90`, `eng_p10/p50/p90`) + `feature_pipeline.joblib` in `ml/models/` and writes `ml/validation_report.json`:
```bash
python -m ml.influencer_intel
```

### 4. Start the FastAPI Backend
```bash
uvicorn backend.main:app --port 8000
```
Health check: `GET http://127.0.0.1:8000/api/health`

### 5. Start the Next.js Frontend
```bash
cd frontend && npm install && npm run dev
```
Open `http://localhost:3000` in your browser.

### 6. Run Verification Suite
```bash
python -m pytest -v
cd frontend && npm run build
```

---

## Ethics, Anonymization & Simulation Notice

- **Zero Real Creator Names**: All real creator names, `@handles`, emails, and channel/profile URLs are stripped prior to writing `data/processed/`. Creators are represented solely by opaque IDs (`Creator_001` through `Creator_085`). The local reverse-mapping file (`data/raw/mapping_DO_NOT_COMMIT.json`) is excluded via `.gitignore`.
- **`[Simulated]` Pricing & Briefs**: All creator rate cards (`estimated_price_inr`) and sample brand briefs in `data/processed/simulated_meta.json` are explicitly tagged **`[Simulated]`** and derived transparently from `train_median_views` and `follower_tier` for hackathon modeling only.
- **No Data Leakage**: All creator summary metrics and ML rolling features are computed strictly from historical `split="train"` posts (`shift(1)` causal windows); `follower_count` is explicitly documented as `recorded_at_fetch=True`.
