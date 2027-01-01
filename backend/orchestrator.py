"""Campaign Orchestrator: Goal Parser, Conflict Resolution, Knapsack Optimizer, and Pushback Refinement."""

from __future__ import annotations

import json
import os
import re
import uuid
from functools import lru_cache
from pathlib import Path
from typing import Any

import httpx
try:
    from dotenv import load_dotenv
    load_dotenv(Path(__file__).resolve().parent.parent / ".env")
except Exception:
    pass

from backend.schemas import (
    CampaignPlanResponse,
    ConflictRecord,
    CreatorAllocation,
    CreatorAuditSummary,
    CreatorPrediction,
    ExcludedCreator,
    ParsedGoal,
    PlanDiff,
    PlanExplainability,
    PlanGenerateRequest,
    PlanRefineRequest,
    PlanRefineResponse,
    PlanTotals,
    TrendSignal,
)
from ml.campaign_auditor import audit_creator
from ml.influencer_intel import predict_creator_performance
from ml.trend_scout import get_trending_topics

ROOT_DIR = Path(__file__).resolve().parent.parent
SIMULATED_META_PATH = ROOT_DIR / "data" / "processed" / "simulated_meta.json"
VALIDATION_REPORT_PATH = ROOT_DIR / "ml" / "validation_report.json"

DIMINISHING_RETURNS = [1.0, 0.85, 0.72, 0.60, 0.50]

NICHE_KEYWORDS: dict[str, tuple[str, ...]] = {
    "Skincare/Beauty": (
        "sunscreen",
        "spf",
        "skincare",
        "skin",
        "beauty",
        "serum",
        "moisturizer",
        "cleanser",
        "acne",
        "glow",
        "makeup",
        "cosmetic",
        "uv",
    ),
    "College/Lifestyle": (
        "college",
        "student",
        "students",
        "campus",
        "hostel",
        "dorm",
        "lifestyle",
        "study",
        "exam",
        "desk",
        "routine",
        "gen z",
        "youth",
        "freshers",
    ),
    "Tech/Gadgets": (
        "tech",
        "gadget",
        "gadgets",
        "earbuds",
        "tws",
        "laptop",
        "phone",
        "coding",
        "coder",
        "coders",
        "software",
        "app",
        "ai",
        "headphones",
        "keyboard",
    ),
    "Fitness": (
        "fitness",
        "protein",
        "workout",
        "gym",
        "health",
        "nutrition",
        "supplement",
        "running",
        "yoga",
        "macro",
        "muscle",
    ),
    "Finance": (
        "finance",
        "upi",
        "savings",
        "bank",
        "investing",
        "investment",
        "mutual fund",
        "credit",
        "stipend",
        "budgeting",
        "fintech",
        "tax",
        "crypto",
    ),
}

_CREATOR_ID_RE = re.compile(r"\bcreator[_\s-]*0*(\d+)\b", re.IGNORECASE)
_TREND_CACHE: dict[tuple[tuple[str, ...], str | None, int], dict[str, Any]] = {}
_PRED_CACHE: dict[tuple[str, str, str | None], dict[str, Any]] = {}
_AUDIT_CACHE: dict[tuple[str, str, tuple[str, ...]], dict[str, Any]] = {}


@lru_cache(maxsize=1)
def _load_simulated_meta() -> dict[str, Any]:
    with open(SIMULATED_META_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def load_validation_report() -> dict[str, Any]:
    with open(VALIDATION_REPORT_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def normalize_creator_id(raw_id: str) -> str:
    """Normalize Creator_5 / Creator_05 / Creator_005 -> Creator_005."""
    m = _CREATOR_ID_RE.search(raw_id.strip())
    if not m:
        return raw_id.strip()
    num = int(m.group(1))
    return f"Creator_{num:03d}"


def _extract_creator_ids(text: str) -> list[str]:
    ids: list[str] = []
    for m in _CREATOR_ID_RE.finditer(text):
        cid = f"Creator_{int(m.group(1)):03d}"
        if cid not in ids:
            ids.append(cid)
    return ids


def _parse_budget_inr(text: str, default: int = 500_000) -> int:
    """Extract INR budget from Indian/standard currency expressions."""
    patterns = [
        # e.g. "1.5 crore", "2 cr"
        (r"(\d+(?:\.\d+)?)\s*(?:crores?|cr)\b", 10_000_000),
        # e.g. "10 lakh", "7.5 lakhs", "10L"
        (r"(\d+(?:\.\d+)?)\s*(?:lakhs?|lacs?|l)\b", 100_000),
        # e.g. "50k", "250k"
        (r"(\d+(?:\.\d+)?)\s*k\b", 1_000),
        # e.g. "₹10,00,000", "Rs. 6,00,000", "INR 750000"
        (r"(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)", 1),
        # e.g. "10,00,000 budget" or "budget of 6,00,000"
        (r"(?:budget\s*(?:of|to|is|=|:)?\s*)([\d,]+)", 1),
        (r"([\d,]{5,})\s*(?:budget|inr|rupees?)\b", 1),
    ]
    for pattern, mult in patterns:
        m = re.search(pattern, text, re.IGNORECASE)
        if m:
            raw_num = m.group(1).replace(",", "")
            try:
                val = int(round(float(raw_num) * mult))
                if val > 0:
                    return val
            except ValueError:
                continue
    return default


def _deterministic_parse_goal(
    prompt: str,
    explicit_avoid_topics: list[str] | None = None,
) -> ParsedGoal:
    """Deterministic NLP goal parser that works 100% reliably without external API keys."""
    lower = prompt.lower()
    budget_inr = _parse_budget_inr(prompt, default=500_000)

    # Infer target niches and topics
    matched_niches: list[str] = []
    inferred_topics: list[str] = []
    for niche, kws in NICHE_KEYWORDS.items():
        hits = [kw for kw in kws if re.search(rf"\b{re.escape(kw)}\b", lower)]
        if hits:
            matched_niches.append(niche)
            for h in hits:
                if h not in inferred_topics:
                    inferred_topics.append(h)

    if not matched_niches:
        matched_niches = ["College/Lifestyle", "Skincare/Beauty"]

    if not inferred_topics:
        words = re.findall(r"[a-z]{3,}", lower)
        stop = {"launching", "budget", "campaign", "brand", "for", "with", "the", "and"}
        inferred_topics = [w for w in words if w not in stop][:5] or ["lifestyle"]

    # Extract target audience
    aud_match = re.search(
        r"(?:for|targeting|aimed at)\s+([a-z0-9\s,&/-]{3,45}?)(?:,|with|\.|budget|₹|rs\.?|inr|$)",
        prompt,
        re.IGNORECASE,
    )
    if aud_match:
        target_audience = aud_match.group(1).strip(" ,.-")
    else:
        target_audience = f"Audience interested in {', '.join(matched_niches)}"

    # Extract avoid topics
    avoid_topics: list[str] = []
    avoid_matches = re.findall(
        r"(?:avoid|exclude|without|no)\s+([a-z0-9\s,&/-]{2,40}?)(?:,|\.|budget|and\s+focus|$)",
        lower,
    )
    for chunk in avoid_matches:
        for part in re.split(r"\s*(?:,|and|/)\s*", chunk.strip()):
            p = part.strip(" .")
            if p and p not in {"creators", "suspicious"} and p not in avoid_topics:
                avoid_topics.append(p)
    if explicit_avoid_topics:
        for t in explicit_avoid_topics:
            clean_t = t.strip().lower()
            if clean_t and clean_t not in avoid_topics:
                avoid_topics.append(clean_t)

    # Primary KPI
    if any(w in lower for w in ("engagement", "comment", "trust", "community", "conversion")):
        primary_kpi = "engagement"
    elif any(w in lower for w in ("reach", "awareness", "views", "impressions", "launch")):
        primary_kpi = "views"
    else:
        primary_kpi = "balanced"

    return ParsedGoal(
        raw_prompt=prompt,
        target_audience=target_audience,
        inferred_topics=inferred_topics[:8],
        target_niches=matched_niches,
        avoid_topics=avoid_topics,
        budget_inr=budget_inr,
        primary_kpi=primary_kpi,  # type: ignore[arg-type]
        parser_mode="deterministic",
    )


def _call_gemini_json(system_msg: str, user_msg: str, timeout: float = 15.0) -> dict[str, Any] | None:
    """Call Gemini REST API with JSON output and automatic flash model fallback."""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return None
    models = [
        os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite"),
        "gemini-3.8-flash",
        "gemini-flash-latest",
    ]
    payload = {
        "systemInstruction": {"parts": [{"text": system_msg}]},
        "contents": [{"parts": [{"text": user_msg}]}],
        "generationConfig": {"temperature": 0.1, "responseMimeType": "application/json"},
    }
    for model in models:
        try:
            resp = httpx.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}",
                json=payload,
                timeout=timeout,
            )
            if resp.status_code == 200:
                text = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
                return json.loads(text)
        except Exception:
            continue
    return None


def _try_llm_parse_goal(
    prompt: str,
    explicit_avoid_topics: list[str] | None = None,
) -> ParsedGoal | None:
    """Optional Gemini / OpenAI LLM goal parser when API key is present."""
    system_msg = (
        "Extract campaign fields as strict JSON with keys: "
        "target_audience (string), inferred_topics (list[str]), "
        "target_niches (subset of ['College/Lifestyle','Finance','Fitness','Skincare/Beauty','Tech/Gadgets']), "
        "avoid_topics (list[str]), budget_inr (int), primary_kpi ('views'|'engagement'|'balanced'). "
        "Convert Indian currency (e.g. '10 lakh' -> 1000000, '1 crore' -> 10000000) accurately."
    )
    data = _call_gemini_json(system_msg, prompt)
    mode = "llm_gemini"

    if data is None:
        api_key = os.getenv("OPENAI_API_KEY", "").strip()
        if not api_key:
            return None
        try:
            resp = httpx.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {api_key}"},
                json={
                    "model": os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
                    "temperature": 0,
                    "response_format": {"type": "json_object"},
                    "messages": [
                        {"role": "system", "content": system_msg},
                        {"role": "user", "content": prompt},
                    ],
                },
                timeout=6.0,
            )
            resp.raise_for_status()
            data = json.loads(resp.json()["choices"][0]["message"]["content"])
            mode = "llm"
        except Exception:
            return None

    try:
        avoid = list({*(data.get("avoid_topics") or []), *(explicit_avoid_topics or [])})
        valid_niches = {"College/Lifestyle", "Finance", "Fitness", "Skincare/Beauty", "Tech/Gadgets"}
        niches = [str(x) for x in (data.get("target_niches") or []) if str(x) in valid_niches]
        if not niches:
            niches = _deterministic_parse_goal(prompt).target_niches
        return ParsedGoal(
            raw_prompt=prompt,
            target_audience=str(data.get("target_audience") or "General"),
            inferred_topics=[str(x) for x in (data.get("inferred_topics") or ["lifestyle"])],
            target_niches=niches,
            avoid_topics=[str(x).lower() for x in avoid],
            budget_inr=max(1000, int(data.get("budget_inr") or _parse_budget_inr(prompt))),
            primary_kpi=data.get("primary_kpi", "balanced") if data.get("primary_kpi") in ("views", "engagement", "balanced") else "balanced",
            parser_mode=mode,
        )
    except Exception:
        return None


def parse_goal(
    prompt: str,
    explicit_avoid_topics: list[str] | None = None,
) -> ParsedGoal:
    """Parse plain-English prompt into structured campaign parameters."""
    llm_parsed = _try_llm_parse_goal(prompt, explicit_avoid_topics)
    if llm_parsed is not None:
        return llm_parsed
    return _deterministic_parse_goal(prompt, explicit_avoid_topics)


def _cached_trends(keywords: list[str], cutoff_date: str | None, top_k: int = 5) -> dict[str, Any]:
    key = (tuple(keywords), cutoff_date, top_k)
    if key not in _TREND_CACHE:
        _TREND_CACHE[key] = get_trending_topics(
            target_keywords=keywords,
            cutoff_date=cutoff_date,
            top_k=top_k,
        )
    return _TREND_CACHE[key]


def _cached_predict(creator_id: str, topic: str, cutoff_date: str | None) -> dict[str, Any]:
    key = (creator_id, topic, cutoff_date)
    if key not in _PRED_CACHE:
        _PRED_CACHE[key] = predict_creator_performance(
            creator_id=creator_id,
            topic=topic,
            cutoff_date=cutoff_date,
        )
    return _PRED_CACHE[key]


def _cached_audit(creator_id: str, brand_goal: str, avoid_topics: list[str]) -> dict[str, Any]:
    key = (creator_id, brand_goal, tuple(sorted(avoid_topics)))
    if key not in _AUDIT_CACHE:
        _AUDIT_CACHE[key] = audit_creator(
            creator_id=creator_id,
            brand_goal=brand_goal,
            avoid_topics=avoid_topics or None,
        )
    return _AUDIT_CACHE[key]


def _match_trend_for_niche(niche: str, trend_result: dict[str, Any]) -> TrendSignal | None:
    """Find best matching Trend Scout topic cluster for a creator's niche."""
    candidates = trend_result.get("matched_topics") or trend_result.get("top_trending_topics") or []
    for t in candidates:
        if t.get("dominant_niche") == niche:
            return TrendSignal(
                topic_label=str(t["topic_label"]),
                trajectory=str(t["trajectory"]),
                growth_rate_pct=float(t["growth_rate_pct"]),
                trend_confidence=float(t["trend_confidence"]),
                relevance_score=float(t.get("relevance_score", 0.0)),
            )
    if candidates:
        t = candidates[0]
        return TrendSignal(
            topic_label=str(t["topic_label"]),
            trajectory=str(t["trajectory"]),
            growth_rate_pct=float(t["growth_rate_pct"]),
            trend_confidence=float(t["trend_confidence"]),
            relevance_score=float(t.get("relevance_score", 0.0)),
        )
    return None


def _select_candidate_pool(
    pricing_rows: list[dict[str, Any]],
    target_niches: list[str],
    include_ids: set[str],
    pool_limit: int = 35,
) -> list[dict[str, Any]]:
    """Select relevant candidate creators by target niches + top efficiency fallback."""
    primary = [r for r in pricing_rows if r["niche"] in target_niches or r["creator_id"] in include_ids]
    if len(primary) >= pool_limit:
        return primary

    seen = {r["creator_id"] for r in primary}
    secondary = [r for r in pricing_rows if r["creator_id"] not in seen]
    secondary.sort(
        key=lambda r: float(r["train_median_views"]) / max(float(r["estimated_price_inr"]), 1.0),
        reverse=True,
    )
    needed = max(0, pool_limit - len(primary))
    return primary + secondary[:needed]


def _score_marginal_value(
    pred: dict[str, Any],
    audit: dict[str, Any],
    trend: TrendSignal | None,
    primary_kpi: str,
    post_index: int,
    trust_multiplier: float,
) -> float:
    """Compute marginal campaign value for post_index (0-based) of a creator."""
    p50_views = float(pred["p50"])
    eng_p50 = float(pred["engagement_rate"]["p50"])
    if primary_kpi == "views":
        base = p50_views
    elif primary_kpi == "engagement":
        base = p50_views * max(eng_p50, 0.001) * 20.0
    else:
        base = p50_views * (0.65 + 8.0 * eng_p50)

    brand_fit = float(audit["brand_fit_score"])
    fit_mult = 0.5 + brand_fit

    trend_mult = 1.0
    if trend is not None:
        traj = trend.trajectory
        if traj == "rising":
            trend_mult = 1.15
        elif traj == "peaking":
            trend_mult = 1.05
        elif traj == "fading":
            trend_mult = 0.85

    diminishing = DIMINISHING_RETURNS[min(post_index, len(DIMINISHING_RETURNS) - 1)]
    return base * fit_mult * trend_mult * trust_multiplier * diminishing


def _build_plan_core(
    parsed_goal: ParsedGoal,
    cutoff_date: str | None = None,
    max_creators: int = 10,
    max_posts_per_creator: int = 3,
    force_exclude_ids: set[str] | None = None,
    verified_only: bool = False,
    extra_include_ids: set[str] | None = None,
) -> tuple[CampaignPlanResponse, list[dict[str, Any]]]:
    """Run all 3 ML agents, resolve conflicts, optimize budget, and build response."""
    meta = _load_simulated_meta()
    pricing_rows: list[dict[str, Any]] = meta["creator_pricing"]
    disclaimer: str = meta.get(
        "disclaimer",
        "[Simulated] All creator pricing and brand briefs are simulated for hackathon modeling only.",
    )

    force_exclude = force_exclude_ids or set()
    include_ids = extra_include_ids or set()

    trend_result = _cached_trends(parsed_goal.inferred_topics, cutoff_date, top_k=5)
    primary_topic = " ".join(parsed_goal.inferred_topics[:4])

    candidates_meta = _select_candidate_pool(
        pricing_rows=pricing_rows,
        target_niches=parsed_goal.target_niches,
        include_ids=include_ids,
        pool_limit=35,
    )

    evaluated: list[dict[str, Any]] = []
    conflicts: list[ConflictRecord] = []
    excluded_list: list[ExcludedCreator] = []

    for row in candidates_meta:
        cid = row["creator_id"]
        unit_price = int(row["estimated_price_inr"])
        pred = _cached_predict(cid, primary_topic, cutoff_date)
        audit = _cached_audit(cid, parsed_goal.raw_prompt, parsed_goal.avoid_topics)
        trend = _match_trend_for_niche(row["niche"], trend_result)

        trust_status = audit["trust_status"]
        brand_fit = float(audit["brand_fit_score"])
        fit_reason = str(audit["fit_reason"])
        anomaly_flags: list[str] = list(audit["anomaly_flags"])
        p50_views = float(pred["p50"])
        usual_views = float(pred["usual_views"])

        # Conflict Detection & Resolution
        conflict_detected = False
        conflict_note: str | None = None
        max_posts_allowed = max_posts_per_creator
        trust_multiplier = 1.0
        exclude_reason: str | None = None

        positive_trend = trend is not None and trend.trajectory in ("rising", "peaking")
        strong_views = p50_views >= usual_views or p50_views >= 25_000

        if cid in force_exclude:
            exclude_reason = "Excluded by user refinement request."
        elif trust_status == "suspicious":
            conflict_detected = True
            conflict_note = (
                f"Conflict settled: Trend Scout/Influencer Intel showed upside "
                f"(p50={int(round(p50_views)):,} views"
                + (f", trend={trend.trajectory}" if trend else "")
                + f"), BUT Campaign Auditor flagged {cid} as 'suspicious' "
                f"({anomaly_flags[0] if anomaly_flags else 'statistical anomaly'}). "
                f"Excluded from allocation to protect campaign integrity."
            )
            exclude_reason = f"Excluded by Conflict Resolution: trust_status='suspicious'."
            conflicts.append(
                ConflictRecord(
                    creator_id=cid,
                    conflict_type="trust_vs_reach",
                    signals={
                        "predicted_p50_views": round(p50_views, 2),
                        "trend_trajectory": trend.trajectory if trend else None,
                        "trust_status": trust_status,
                        "anomaly_flags": anomaly_flags,
                    },
                    resolution="excluded",
                    conflict_resolution_note=conflict_note,
                )
            )
        elif verified_only and trust_status != "verified":
            conflict_detected = True
            conflict_note = (
                f"Excluded under strict verified-only safety filter: trust_status='{trust_status}' "
                f"({anomaly_flags[0] if anomaly_flags else 'anomaly flagged'})."
            )
            exclude_reason = conflict_note
            conflicts.append(
                ConflictRecord(
                    creator_id=cid,
                    conflict_type="safety_filter",
                    signals={"trust_status": trust_status, "anomaly_flags": anomaly_flags},
                    resolution="excluded",
                    conflict_resolution_note=conflict_note,
                )
            )
        elif "Avoid-topic conflicts detected" in fit_reason:
            conflict_detected = True
            conflict_note = (
                f"Conflict settled: {cid} has {int(round(p50_views)):,} predicted p50 views, "
                f"BUT Campaign Auditor detected avoid-topic overlap ({fit_reason}). Excluded."
            )
            exclude_reason = "Excluded due to avoid-topic conflict."
            conflicts.append(
                ConflictRecord(
                    creator_id=cid,
                    conflict_type="brand_safety_avoid_topic",
                    signals={"predicted_p50_views": round(p50_views, 2), "brand_fit_score": brand_fit},
                    resolution="excluded",
                    conflict_resolution_note=conflict_note,
                )
            )
        elif trust_status == "caution":
            max_posts_allowed = 1
            trust_multiplier = 0.75
            if positive_trend or strong_views:
                conflict_detected = True
                conflict_note = (
                    f"Conflict settled: {cid} shows strong reach (p50={int(round(p50_views)):,} views"
                    + (f", trend={trend.trajectory}" if trend else "")
                    + f"), BUT Campaign Auditor marked trust_status='caution' "
                    f"({anomaly_flags[0] if anomaly_flags else 'engagement variance'}). "
                    f"Capped at 1 post with a 25% risk discount."
                )
                conflicts.append(
                    ConflictRecord(
                        creator_id=cid,
                        conflict_type="caution_cap",
                        signals={
                            "predicted_p50_views": round(p50_views, 2),
                            "trend_trajectory": trend.trajectory if trend else None,
                            "trust_status": trust_status,
                            "anomaly_flags": anomaly_flags,
                        },
                        resolution="capped_at_1_post",
                        conflict_resolution_note=conflict_note,
                    )
                )
        elif brand_fit < 0.15 and (positive_trend or strong_views):
            max_posts_allowed = 1
            trust_multiplier = 0.65
            conflict_detected = True
            conflict_note = (
                f"Conflict settled: {cid} has {int(round(p50_views)):,} predicted views, "
                f"BUT low brand_fit_score={brand_fit:.2f}. Capped at 1 post with fit penalty."
            )
            conflicts.append(
                ConflictRecord(
                    creator_id=cid,
                    conflict_type="low_brand_fit",
                    signals={"predicted_p50_views": round(p50_views, 2), "brand_fit_score": brand_fit},
                    resolution="capped_and_penalized",
                    conflict_resolution_note=conflict_note,
                )
            )

        entry = {
            "meta": row,
            "pred": pred,
            "audit": audit,
            "trend": trend,
            "unit_price": unit_price,
            "max_posts_allowed": max_posts_allowed if exclude_reason is None else 0,
            "trust_multiplier": trust_multiplier,
            "conflict_detected": conflict_detected,
            "conflict_note": conflict_note,
            "exclude_reason": exclude_reason,
            "roi_views_per_1k": round((p50_views / max(unit_price, 1)) * 1000.0, 2),
        }
        evaluated.append(entry)

        if exclude_reason is not None:
            excluded_list.append(
                ExcludedCreator(
                    creator_id=cid,
                    platform=row["platform"],
                    niche=row["niche"],
                    trust_status=trust_status,
                    brand_fit_score=brand_fit,
                    predicted_views_p50=round(p50_views, 2),
                    unit_price_inr=unit_price,
                    is_simulated=True,
                    exclusion_reason=exclude_reason,
                    conflict_resolution_note=conflict_note,
                )
            )

    # Knapsack / Marginal-ROI Budget Optimizer
    eligible = [e for e in evaluated if e["max_posts_allowed"] > 0]
    counts: dict[str, int] = {e["meta"]["creator_id"]: 0 for e in eligible}
    remaining_budget = parsed_goal.budget_inr
    selected_creator_ids: set[str] = set()

    while True:
        best_choice: tuple[float, dict[str, Any]] | None = None
        for e in eligible:
            cid = e["meta"]["creator_id"]
            curr_posts = counts[cid]
            if curr_posts >= e["max_posts_allowed"]:
                continue
            if curr_posts == 0 and len(selected_creator_ids) >= max_creators:
                continue
            cost = e["unit_price"]
            if cost > remaining_budget:
                continue
            val = _score_marginal_value(
                pred=e["pred"],
                audit=e["audit"],
                trend=e["trend"],
                primary_kpi=parsed_goal.primary_kpi,
                post_index=curr_posts,
                trust_multiplier=e["trust_multiplier"],
            )
            roi_per_rupee = val / max(cost, 1)
            if best_choice is None or roi_per_rupee > best_choice[0]:
                best_choice = (roi_per_rupee, e)

        if best_choice is None:
            break

        chosen = best_choice[1]
        chosen_id = chosen["meta"]["creator_id"]
        counts[chosen_id] += 1
        selected_creator_ids.add(chosen_id)
        remaining_budget -= chosen["unit_price"]

    # Track skipped eligible creators for explainability ("what_was_given_up")
    unselected_eligible = [
        e for e in eligible if counts[e["meta"]["creator_id"]] == 0
    ]
    unselected_eligible.sort(
        key=lambda e: _score_marginal_value(
            e["pred"], e["audit"], e["trend"], parsed_goal.primary_kpi, 0, e["trust_multiplier"]
        )
        / max(e["unit_price"], 1),
        reverse=True,
    )

    for e in unselected_eligible[:10]:
        row = e["meta"]
        reason = (
            f"Outranked on ROI ({e['roi_views_per_1k']:.1f} views/₹1k [Simulated]) "
            f"or exceeded remaining budget / max_creators={max_creators}."
        )
        excluded_list.append(
            ExcludedCreator(
                creator_id=row["creator_id"],
                platform=row["platform"],
                niche=row["niche"],
                trust_status=e["audit"]["trust_status"],
                brand_fit_score=float(e["audit"]["brand_fit_score"]),
                predicted_views_p50=round(float(e["pred"]["p50"]), 2),
                unit_price_inr=e["unit_price"],
                is_simulated=True,
                exclusion_reason=reason,
                conflict_resolution_note=e["conflict_note"],
            )
        )

    top_alt = unselected_eligible[0] if unselected_eligible else None

    selected_allocations: list[CreatorAllocation] = []
    tot_v_p10 = tot_v_p50 = tot_v_p90 = 0.0
    tot_e_p10 = tot_e_p50 = tot_e_p90 = 0.0
    tot_spent = 0
    tot_posts = 0

    for e in eligible:
        cid = e["meta"]["creator_id"]
        n_posts = counts[cid]
        if n_posts <= 0:
            continue

        row = e["meta"]
        pred = e["pred"]
        audit = e["audit"]
        trend: TrendSignal | None = e["trend"]
        unit_price = e["unit_price"]
        total_cost = unit_price * n_posts

        v10 = float(pred["p10"]) * n_posts
        v50 = float(pred["p50"]) * n_posts
        v90 = float(pred["p90"]) * n_posts
        e10 = v10 * float(pred["engagement_rate"]["p10"])
        e50 = v50 * float(pred["engagement_rate"]["p50"])
        e90 = v90 * float(pred["engagement_rate"]["p90"])

        tot_v_p10 += v10
        tot_v_p50 += v50
        tot_v_p90 += v90
        tot_e_p10 += e10
        tot_e_p50 += e50
        tot_e_p90 += e90
        tot_spent += total_cost
        tot_posts += n_posts

        why_backed = (
            f"{cid} ({row['niche']}, {row['follower_tier']}) is projected at "
            f"{int(round(pred['p50'])):,} p50 views/post (lift {pred['lift_vs_usual']:+.1%} vs usual "
            f"{int(round(pred['usual_views'])):,}), brand_fit={audit['brand_fit_score']:.2f}, "
            f"trust='{audit['trust_status']}', at ₹{unit_price:,} [Simulated] per post "
            f"({e['roi_views_per_1k']:.1f} views/₹1k)."
        )
        if top_alt is not None:
            alt_id = top_alt["meta"]["creator_id"]
            what_given_up = (
                f"Passed over {alt_id} ({top_alt['meta']['niche']}, "
                f"p50={int(round(top_alt['pred']['p50'])):,}, ₹{top_alt['unit_price']:,} [Simulated]) "
                f"to maximize ROI within ₹{parsed_goal.budget_inr:,}."
            )
        else:
            what_given_up = "No higher-ROI eligible candidate was left unallocated within budget."

        risk_parts = [
            f"80% interval spans [{int(round(v10)):,}, {int(round(v90)):,}] total views "
            f"(sample_size={pred['sample_size']} prior posts)."
        ]
        if audit["anomaly_flags"]:
            risk_parts.append(f"Auditor note: {audit['anomaly_flags'][0]}")
        if trend and trend.trajectory == "fading":
            risk_parts.append(f"Topic '{trend.topic_label}' is fading ({trend.growth_rate_pct:+.1f}%).")
        what_wrong = " ".join(risk_parts)

        selected_allocations.append(
            CreatorAllocation(
                creator_id=cid,
                platform=row["platform"],
                niche=row["niche"],
                follower_tier=row["follower_tier"],
                follower_count=int(row["follower_count"]),
                posts_count=n_posts,
                unit_price_inr=unit_price,
                total_cost_inr=total_cost,
                deliverable=row["deliverable"],
                is_simulated=True,
                pricing_label=row.get("pricing_label", "[Simulated]"),
                predicted_views_p10=round(v10, 2),
                predicted_views_p50=round(v50, 2),
                predicted_views_p90=round(v90, 2),
                expected_engagements_p10=round(e10, 2),
                expected_engagements_p50=round(e50, 2),
                expected_engagements_p90=round(e90, 2),
                predicted_per_post=CreatorPrediction(
                    p10=float(pred["p10"]),
                    p50=float(pred["p50"]),
                    p90=float(pred["p90"]),
                    engagement_rate_p10=float(pred["engagement_rate"]["p10"]),
                    engagement_rate_p50=float(pred["engagement_rate"]["p50"]),
                    engagement_rate_p90=float(pred["engagement_rate"]["p90"]),
                    usual_views=float(pred["usual_views"]),
                    lift_vs_usual=float(pred["lift_vs_usual"]),
                    sample_size=int(pred["sample_size"]),
                    confidence_note=str(pred["confidence_note"]),
                ),
                audit=CreatorAuditSummary(
                    trust_status=audit["trust_status"],
                    anomaly_flags=list(audit["anomaly_flags"]),
                    brand_fit_score=float(audit["brand_fit_score"]),
                    fit_reason=str(audit["fit_reason"]),
                ),
                trend_signal=trend,
                roi_views_per_1k_inr=e["roi_views_per_1k"],
                conflict_detected=e["conflict_detected"],
                conflict_resolution_note=e["conflict_note"],
                why_backed=why_backed,
                what_was_given_up=what_given_up,
                what_could_prove_wrong=what_wrong,
            )
        )

    selected_allocations.sort(key=lambda a: a.predicted_views_p50, reverse=True)
    blended_cpm = (tot_spent / max(tot_v_p50, 1.0)) * 1000.0 if tot_v_p50 > 0 else 0.0

    plan_why = (
        f"Allocated ₹{tot_spent:,} [Simulated] across {len(selected_allocations)} creators "
        f"({tot_posts} total posts) targeting {', '.join(parsed_goal.target_niches)}, "
        f"projecting {int(round(tot_v_p50)):,} p50 views (p10–p90: {int(round(tot_v_p10)):,}–{int(round(tot_v_p90)):,}) "
        f"and {int(round(tot_e_p50)):,} p50 engagements."
    )
    if conflicts:
        plan_why += f" Resolved {len(conflicts)} agent conflict(s) via trust caps/exclusions."

    if top_alt is not None:
        plan_given_up = (
            f"Left ₹{parsed_goal.budget_inr - tot_spent:,} unspent and skipped {len(unselected_eligible)} "
            f"lower-ROI eligible creators (highest skipped: {top_alt['meta']['creator_id']} at "
            f"{top_alt['roi_views_per_1k']:.1f} views/₹1k [Simulated])."
        )
    else:
        plan_given_up = f"Left ₹{parsed_goal.budget_inr - tot_spent:,} unspent; all eligible candidates allocated."

    plan_wrong = (
        f"Portfolio outcome has an 80% prediction interval of {int(round(tot_v_p10)):,} to "
        f"{int(round(tot_v_p90)):,} views; actuals could fall below p10 if topic momentum shifts "
        f"or macro-tier variance spikes (all pricing is [Simulated])."
    )

    plan = CampaignPlanResponse(
        plan_id=str(uuid.uuid4())[:8],
        parsed_goal=parsed_goal,
        selected_creators=selected_allocations,
        excluded_or_skipped=excluded_list,
        conflicts_resolved=conflicts,
        trend_summary=trend_result.get("summary", {}),
        totals=PlanTotals(
            budget_inr=parsed_goal.budget_inr,
            budget_spent_inr=tot_spent,
            budget_remaining_inr=parsed_goal.budget_inr - tot_spent,
            total_posts=tot_posts,
            num_creators=len(selected_allocations),
            is_simulated_pricing=True,
            pricing_disclaimer=disclaimer,
            expected_views_p10=round(tot_v_p10, 2),
            expected_views_p50=round(tot_v_p50, 2),
            expected_views_p90=round(tot_v_p90, 2),
            expected_engagements_p10=round(tot_e_p10, 2),
            expected_engagements_p50=round(tot_e_p50, 2),
            expected_engagements_p90=round(tot_e_p90, 2),
            blended_cpm_p50_inr=round(blended_cpm, 2),
        ),
        explainability=PlanExplainability(
            why_backed=plan_why,
            what_was_given_up=plan_given_up,
            what_could_prove_wrong=plan_wrong,
        ),
    )
    return plan, evaluated


def generate_plan(req: PlanGenerateRequest) -> CampaignPlanResponse:
    """Generate a full campaign plan from a plain-English prompt."""
    parsed = parse_goal(req.prompt, explicit_avoid_topics=req.avoid_topics)
    explicit_ids = set(_extract_creator_ids(req.prompt))
    plan, _ = _build_plan_core(
        parsed_goal=parsed,
        cutoff_date=req.cutoff_date,
        max_creators=req.max_creators,
        max_posts_per_creator=req.max_posts_per_creator,
        extra_include_ids=explicit_ids,
    )
    return plan


def _compute_diff(before: CampaignPlanResponse, after: CampaignPlanResponse) -> PlanDiff:
    before_map = {c.creator_id: c.posts_count for c in before.selected_creators}
    after_map = {c.creator_id: c.posts_count for c in after.selected_creators}

    added = sorted(cid for cid in after_map if cid not in before_map)
    removed = sorted(cid for cid in before_map if cid not in after_map)
    modified = [
        {"creator_id": cid, "posts_before": before_map[cid], "posts_after": after_map[cid]}
        for cid in sorted(set(before_map) & set(after_map))
        if before_map[cid] != after_map[cid]
    ]

    return PlanDiff(
        budget_before_inr=before.totals.budget_inr,
        budget_after_inr=after.totals.budget_inr,
        spent_before_inr=before.totals.budget_spent_inr,
        spent_after_inr=after.totals.budget_spent_inr,
        expected_views_p50_before=before.totals.expected_views_p50,
        expected_views_p50_after=after.totals.expected_views_p50,
        expected_views_p50_delta=round(
            after.totals.expected_views_p50 - before.totals.expected_views_p50, 2
        ),
        added_creators=added,
        removed_creators=removed,
        modified_posts=modified,
    )


def refine_plan(req: PlanRefineRequest) -> PlanRefineResponse:
    """Handle natural-language pushbacks on an existing campaign plan."""
    prev = req.previous_plan
    pushback = req.pushback.strip()
    lower = pushback.lower()
    mentioned_ids = _extract_creator_ids(pushback)

    # 1. "Why not Creator_05?"
    if mentioned_ids and any(p in lower for p in ("why not", "why wasn't", "why wasnt", "exclude", "missing")):
        if "swap" not in lower and "replace" not in lower:
            target_id = mentioned_ids[0]
            meta = _load_simulated_meta()
            row_match = [r for r in meta["creator_pricing"] if r["creator_id"] == target_id]
            if not row_match:
                explanation = f"{target_id} does not exist in simulated_meta.json."
            else:
                row = row_match[0]
                in_selected = next(
                    (c for c in prev.selected_creators if c.creator_id == target_id), None
                )
                in_excluded = next(
                    (e for e in prev.excluded_or_skipped if e.creator_id == target_id), None
                )
                if in_selected:
                    explanation = (
                        f"{target_id} IS already included in the plan with {in_selected.posts_count} post(s) "
                        f"at ₹{in_selected.total_cost_inr:,} [Simulated] ({in_selected.predicted_views_p50:,.0f} p50 views)."
                    )
                elif in_excluded:
                    explanation = (
                        f"{target_id} ({row['niche']}, ₹{row['estimated_price_inr']:,} [Simulated]) was not selected: "
                        f"{in_excluded.exclusion_reason}"
                        + (f" Note: {in_excluded.conflict_resolution_note}" if in_excluded.conflict_resolution_note else "")
                    )
                else:
                    topic = " ".join(prev.parsed_goal.inferred_topics[:4])
                    pred = _cached_predict(target_id, topic, req.cutoff_date)
                    audit = _cached_audit(
                        target_id, prev.parsed_goal.raw_prompt, prev.parsed_goal.avoid_topics
                    )
                    roi = (float(pred["p50"]) / max(int(row["estimated_price_inr"]), 1)) * 1000.0
                    explanation = (
                        f"{target_id} ({row['niche']}, ₹{row['estimated_price_inr']:,} [Simulated]) was outside the "
                        f"primary niche pool ({', '.join(prev.parsed_goal.target_niches)}) or outranked on ROI: "
                        f"p50={int(round(pred['p50'])):,} views ({roi:.1f} views/₹1k), "
                        f"brand_fit={audit['brand_fit_score']:.2f}, trust_status='{audit['trust_status']}'."
                    )
            return PlanRefineResponse(
                pushback_type="why_not_creator",
                explanation=explanation,
                diff=_compute_diff(prev, prev),
                updated_plan=prev,
            )

    # 2. "Swap Creator_02 for someone safer" / "Replace Creator_001"
    if mentioned_ids and any(w in lower for w in ("swap", "replace", "remove", "drop")):
        target_id = mentioned_ids[0]
        safer_requested = any(w in lower for w in ("safer", "safe", "verified", "trusted", "clean"))
        updated, _ = _build_plan_core(
            parsed_goal=prev.parsed_goal,
            cutoff_date=req.cutoff_date,
            force_exclude_ids={target_id},
            verified_only=safer_requested,
        )
        diff = _compute_diff(prev, updated)
        explanation = (
            f"Removed {target_id}"
            + (" and enforced verified-only trust status" if safer_requested else "")
            + f". Added: {', '.join(diff.added_creators) or 'none'}; "
            f"expected p50 views delta: {diff.expected_views_p50_delta:+,.0f}."
        )
        return PlanRefineResponse(
            pushback_type="swap_creator",
            explanation=explanation,
            diff=diff,
            updated_plan=updated,
        )

    # 3. Budget change: "Cut the budget to ₹6,00,000"
    new_budget = _parse_budget_inr(pushback, default=-1)
    if new_budget > 0 and any(w in lower for w in ("budget", "cut", "reduce", "increase", "₹", "rs", "inr", "lakh", "k")):
        updated_goal = prev.parsed_goal.model_copy(update={"budget_inr": new_budget})
        updated, _ = _build_plan_core(
            parsed_goal=updated_goal,
            cutoff_date=req.cutoff_date,
        )
        diff = _compute_diff(prev, updated)
        explanation = (
            f"Updated budget from ₹{prev.totals.budget_inr:,} to ₹{new_budget:,} [Simulated pricing]. "
            f"Selected {updated.totals.num_creators} creators ({updated.totals.total_posts} posts) "
            f"for {int(round(updated.totals.expected_views_p50)):,} p50 views "
            f"(delta {diff.expected_views_p50_delta:+,.0f})."
        )
        return PlanRefineResponse(
            pushback_type="budget_change",
            explanation=explanation,
            diff=diff,
            updated_plan=updated,
        )

    # 4. Avoid topic / safety filter
    safer_requested = any(w in lower for w in ("safer", "verified only", "no caution", "trusted only"))
    extra_avoids = _deterministic_parse_goal(pushback).avoid_topics
    if safer_requested or extra_avoids:
        merged_avoids = list({*prev.parsed_goal.avoid_topics, *extra_avoids})
        updated_goal = prev.parsed_goal.model_copy(update={"avoid_topics": merged_avoids})
        updated, _ = _build_plan_core(
            parsed_goal=updated_goal,
            cutoff_date=req.cutoff_date,
            verified_only=safer_requested,
        )
        diff = _compute_diff(prev, updated)
        explanation = (
            f"Applied safety/avoid-topic refinement (verified_only={safer_requested}, "
            f"avoid_topics={merged_avoids}). Expected p50 views delta: {diff.expected_views_p50_delta:+,.0f}."
        )
        return PlanRefineResponse(
            pushback_type="avoid_topic_or_safety",
            explanation=explanation,
            diff=diff,
            updated_plan=updated,
        )

    # 5. General refinement fallback
    reparsed = parse_goal(
        f"{prev.parsed_goal.raw_prompt}. Refinement: {pushback}",
        explicit_avoid_topics=prev.parsed_goal.avoid_topics,
    )
    if new_budget <= 0:
        reparsed = reparsed.model_copy(update={"budget_inr": prev.parsed_goal.budget_inr})
    updated, _ = _build_plan_core(parsed_goal=reparsed, cutoff_date=req.cutoff_date)
    diff = _compute_diff(prev, updated)
    return PlanRefineResponse(
        pushback_type="general_refinement",
        explanation=f"Re-optimized plan with refinement '{pushback}'.",
        diff=diff,
        updated_plan=updated,
    )
