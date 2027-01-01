# Spend It Right — 2-Minute Demo Script (0:00–2:00)

**Target**: Crisp 120-second walkthrough for ENCODE 2027 × Live2.ai  
**Stack Running**: FastAPI on `http://127.0.0.1:8000` | Next.js Co-Pilot on `http://localhost:3000`

---

### 0:00 – 0:20 | The Problem & Unclear Goal
- **Screen**: Open `http://localhost:3000` showing the Goal Entry Hero (`"Decide who to back before you spend a rupee."`).
- **Action**: Click the first example brief or type:
  > `Launching a sunscreen for college students, ₹10,00,000 budget`
- **Action**: Click **Generate Plan**.
- **Narration**: *"Most influencer tools sort creators by follower count and hope for the best. With Spend It Right, a marketing manager just enters a plain-English goal—'sunscreen for college students, ₹10,00,000 budget'—and our three ML agents go to work."*

### 0:20 – 0:50 | Inspecting Reasoning, Uncertainty & Conflicts
- **Screen**: Decision Canvas loads with `[Simulated Pricing]` badge, 4 key metrics (Total Budget, Allocated Spend, Expected Views p50, Expected Engagements), and the Creator Allocation List.
- **Action**: Point out a creator row's `p10–p90` prediction band, Trend Scout trajectory pill (`rising`/`peaking`), and Campaign Auditor `trust_status` badge.
- **Action**: Scroll to **Conflicts Resolved** and expand **Excluded / Skipped Creators** to show creators dropped due to `suspicious` engagement anomalies or avoid-topic conflicts.
- **Narration**: *"Every creator is scored on 44 pre-publish features using Quantile Regression—so we see realistic p10-to-p90 bounds, not fake point estimates. When Trend Scout sees upside but Campaign Auditor flags suspicious engagement, our Conflict Resolver automatically excludes or caps that creator before the Knapsack Optimizer allocates a single rupee."*

### 0:50 – 1:15 | Live Pushback #1: Budget Cut
- **Screen**: Bottom **Pushback Bar** (`QUICK_PUSHBACKS`).
- **Action**: Click or type:
  > `Cut budget to ₹6,00,000`
- **Action**: Submit and show the **Plan Updated** diff banner (`budget_before_inr → budget_after_inr`, `spent_before_inr → spent_after_inr`, `expected_views_p50_before → after`).
- **Narration**: *"Managers push back. Say finance cuts our budget to ₹6,00,000. Instead of starting over in a spreadsheet, the optimizer re-solves the knapsack in real time and shows the exact before-and-after spend and view impact."*

### 1:15 – 1:40 | Live Pushback #2: Challenging an Exclusion
- **Screen**: Pushback Bar.
- **Action**: Click or type:
  > `Why not Creator_022?`
- **Action**: Show the **Plan Updated** explanation banner detailing `Creator_022`'s exact predicted views, trust status, brand-fit score, and why it was excluded or outranked.
- **Narration**: *"Or the manager asks: 'Why not Creator_022?' The co-pilot pulls the exact audit trail—predicted p50 reach, trust flags, and marginal ROI per rupee—so every exclusion is defensible."*

### 1:40 – 2:00 | Model Proof & Final Approval
- **Screen**: Open the **Model Proof Drawer** (`ml/validation_report.json` summary), highlight the **+9.6% real test views lift** over picking most-followed creators at identical ₹9,98,500 spend (plus honest macro-tier limits), then close the drawer and review the final approved plan.
- **Narration**: *"Behind the UI, our backtest on held-out chronological posts beats a most-followed baseline by +9.6% real views—with transparent reporting on where the model is strong and where macro viral outliers still challenge it. That's Spend It Right: defensible creator budgets in seconds."*
