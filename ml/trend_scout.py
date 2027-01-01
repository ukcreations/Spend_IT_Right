"""Trend Scout agent: topic clustering and time-series growth forecasting."""

from __future__ import annotations

import json
import math
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

ROOT_DIR = Path(__file__).resolve().parent.parent
DEFAULT_POSTS_PATH = ROOT_DIR / "data" / "processed" / "posts.parquet"

VALID_TRAJECTORIES = ("rising", "peaking", "stable", "fading")

_REDACTION_RE = re.compile(r"\[REDACTED_[A-Z_]+\]", re.IGNORECASE)
_BOILERPLATE_RE = re.compile(
    r"(dm\s+for\s+collabs?|for\s+collabs?\.?|follow\s+or\s+email|link\s*:|full\s+breakdown\s+and\s+honest\s+thoughts)",
    re.IGNORECASE,
)
_NON_ALNUM_RE = re.compile(r"[^a-z0-9\s]+")

_GENERIC_TAGS = {
    "reels",
    "india",
    "creator",
    "ad",
    "sponsored",
    "shorts",
    "youtube",
    "instagram",
    "video",
    "viral",
    "trending",
    "fyp",
}


@dataclass(frozen=True)
class TopicForecast:
    """Forecasted trajectory and metrics for a single topic cluster."""

    cluster_id: int
    topic_label: str
    keywords: list[str]
    dominant_niche: str
    trajectory: str
    growth_rate_pct: float
    trend_confidence: float
    momentum_4w: float
    acceleration: float
    engagement_velocity: float
    post_count: int
    recent_4w_posts: int
    prior_4w_posts: int
    avg_engagement_rate: float
    relevance_score: float = 0.0

    def to_dict(self) -> dict[str, Any]:
        """Convert to a JSON-serializable dictionary."""
        return {
            "cluster_id": int(self.cluster_id),
            "topic_label": self.topic_label,
            "keywords": list(self.keywords),
            "dominant_niche": self.dominant_niche,
            "relevance_score": round(float(self.relevance_score), 4),
            "trajectory": self.trajectory,
            "growth_rate_pct": round(float(self.growth_rate_pct), 2),
            "trend_confidence": round(float(self.trend_confidence), 4),
            "momentum_4w": round(float(self.momentum_4w), 4),
            "acceleration": round(float(self.acceleration), 4),
            "engagement_velocity": round(float(self.engagement_velocity), 4),
            "post_count": int(self.post_count),
            "recent_4w_posts": int(self.recent_4w_posts),
            "prior_4w_posts": int(self.prior_4w_posts),
            "avg_engagement_rate": round(float(self.avg_engagement_rate), 4),
        }


def _parse_tags(raw_tags: Any) -> list[str]:
    """Parse JSON-encoded or comma-separated tags into normalized tokens."""
    if raw_tags is None or (isinstance(raw_tags, float) and math.isnan(raw_tags)):
        return []
    if isinstance(raw_tags, (list, tuple)):
        items = [str(x) for x in raw_tags]
    else:
        text = str(raw_tags).strip()
        if not text:
            return []
        try:
            parsed = json.loads(text)
            if isinstance(parsed, list):
                items = [str(x) for x in parsed]
            else:
                items = [text]
        except json.JSONDecodeError:
            items = [part.strip() for part in text.split(",") if part.strip()]

    cleaned: list[str] = []
    for tag in items:
        token = _NON_ALNUM_RE.sub(" ", tag.lower()).strip()
        if token and token not in _GENERIC_TAGS:
            cleaned.append(token)
    return cleaned


def _clean_text(text: Any) -> str:
    """Remove redaction markers, boilerplate, and punctuation from text."""
    if text is None or (isinstance(text, float) and math.isnan(text)):
        return ""
    s = str(text)
    s = _REDACTION_RE.sub(" ", s)
    s = _BOILERPLATE_RE.sub(" ", s)
    s = _NON_ALNUM_RE.sub(" ", s.lower())
    return re.sub(r"\s+", " ", s).strip()


def _build_post_document(row: pd.Series) -> str:
    """Build a weighted text document from title, tags, and description."""
    title = _clean_text(row.get("title", ""))
    desc = _clean_text(row.get("description", ""))
    tags = " ".join(_parse_tags(row.get("tags", "")))
    # Weight title and tags higher than caption boilerplate
    parts = [title, title, tags, desc]
    return " ".join(p for p in parts if p).strip()


def _parse_cutoff_date(df: pd.DataFrame, cutoff_date: str | None) -> tuple[pd.DataFrame, pd.Timestamp]:
    """Filter posts up to cutoff_date (or latest train timestamp if None) without future leakage."""
    work = df.copy()
    work["timestamp"] = pd.to_datetime(work["timestamp"], utc=True)

    if cutoff_date is None:
        if "split" in work.columns and (work["split"] == "train").any():
            train_df = work[work["split"] == "train"]
            cutoff_ts = train_df["timestamp"].max()
            filtered = train_df[train_df["timestamp"] <= cutoff_ts].copy()
        else:
            cutoff_ts = work["timestamp"].max()
            filtered = work.copy()
        return filtered, cutoff_ts

    raw = str(cutoff_date).strip()
    if not raw:
        raise ValueError("cutoff_date must not be empty when provided.")
    try:
        parsed = pd.Timestamp(raw)
    except Exception as exc:  # pragma: no cover - defensive
        raise ValueError(f"Invalid cutoff_date format: {cutoff_date!r}") from exc

    if parsed.tzinfo is None:
        parsed = parsed.tz_localize("UTC")
    else:
        parsed = parsed.tz_convert("UTC")

    # If a date-only string like "2026-10-31" was given, include the full day.
    if re.fullmatch(r"\d{4}-\d{2}-\d{2}", raw):
        parsed = parsed + pd.Timedelta(hours=23, minutes=59, seconds=59, microseconds=999999)

    filtered = work[work["timestamp"] <= parsed].copy()
    return filtered, parsed


def _normalize_keywords(target_keywords: list[str] | str) -> list[str]:
    """Normalize target_keywords input into a clean list of non-empty strings."""
    if isinstance(target_keywords, str):
        parts = [p.strip() for p in re.split(r"[,;|]+", target_keywords) if p.strip()]
        if not parts and target_keywords.strip():
            parts = [target_keywords.strip()]
        return parts
    return [str(k).strip() for k in target_keywords if str(k).strip()]


def _safe_rel_change(recent: float, prior: float, floor: float = 1.0) -> float:
    """Compute bounded relative change (recent - prior) / max(prior, floor)."""
    denom = max(float(prior), floor)
    return (float(recent) - float(prior)) / denom


def _classify_trajectory(
    momentum_4w: float,
    acceleration: float,
    engagement_velocity: float,
    growth_rate_pct: float,
) -> str:
    """Classify a topic's 2-4 week trajectory into rising, peaking, stable, or fading."""
    if momentum_4w < -0.10 and acceleration < -0.10:
        return "fading"
    if growth_rate_pct >= 5.0:
        if acceleration < -0.15 and momentum_4w > 0.05:
            return "peaking"
        return "rising"
    if growth_rate_pct <= -5.0:
        if momentum_4w > 0.10 and acceleration < -0.20:
            return "peaking"
        return "fading"
    if momentum_4w >= 0.12 and acceleration < -0.15:
        return "peaking"
    if engagement_velocity <= -0.25 and acceleration < -0.10:
        return "fading"
    return "stable"


def _compute_cluster_forecast(
    cluster_df: pd.DataFrame,
    all_df: pd.DataFrame,
    cutoff_ts: pd.Timestamp,
    cluster_id: int,
    keywords: list[str],
) -> TopicForecast:
    """Compute 4-week rolling momentum, acceleration, engagement velocity, and trajectory."""
    # Weekly bins aligned backward from cutoff_ts (8 weeks = 56 days)
    w_seconds = 7 * 86400.0
    ages_days = (cutoff_ts - cluster_df["timestamp"]).dt.total_seconds() / 86400.0
    all_ages_days = (cutoff_ts - all_df["timestamp"]).dt.total_seconds() / 86400.0

    # Engagement rate per post
    views = cluster_df["views"].astype(float).clip(lower=1.0)
    engagements = (cluster_df["likes"].astype(float) + cluster_df["comments"].astype(float))
    eng_rates = engagements / views
    avg_eng_rate = float(eng_rates.mean()) if len(eng_rates) else 0.0

    # 4-week windows: recent [0, 28) days, prior [28, 56) days
    recent_mask = (ages_days >= 0) & (ages_days < 28)
    prior_mask = (ages_days >= 28) & (ages_days < 56)
    recent_4w_posts = int(recent_mask.sum())
    prior_4w_posts = int(prior_mask.sum())

    all_recent = max(int(((all_ages_days >= 0) & (all_ages_days < 28)).sum()), 1)
    all_prior = max(int(((all_ages_days >= 28) & (all_ages_days < 56)).sum()), 1)

    # Share-adjusted 4-week momentum to be resilient to overall platform volume shifts
    recent_share = recent_4w_posts / all_recent
    prior_share = prior_4w_posts / all_prior
    raw_vol_mom = _safe_rel_change(recent_4w_posts, prior_4w_posts, floor=1.0)
    share_mom = _safe_rel_change(recent_share, prior_share, floor=1.0 / max(all_prior, 10))
    momentum_4w = float(np.clip(0.5 * raw_vol_mom + 0.5 * share_mom, -1.5, 2.5))

    # 2-week windows for acceleration:
    # g1 = [0, 14) vs [14, 28), g0 = [14, 28) vs [28, 42)
    w0_14 = int(((ages_days >= 0) & (ages_days < 14)).sum())
    w14_28 = int(((ages_days >= 14) & (ages_days < 28)).sum())
    w28_42 = int(((ages_days >= 28) & (ages_days < 42)).sum())
    g_recent_2w = _safe_rel_change(w0_14, w14_28, floor=1.0)
    g_prior_2w = _safe_rel_change(w14_28, w28_42, floor=1.0)
    acceleration = float(np.clip(g_recent_2w - g_prior_2w, -2.0, 2.0))

    # Engagement velocity: compare mean engagement per post in recent 4w vs prior 4w
    if recent_4w_posts == 0 and prior_4w_posts == 0:
        engagement_velocity = 0.0
    else:
        recent_eng = float(engagements[recent_mask].mean()) if recent_4w_posts > 0 else 0.0
        prior_eng = float(engagements[prior_mask].mean()) if prior_4w_posts > 0 else float(engagements.mean() or 1.0)
        engagement_velocity = float(np.clip(_safe_rel_change(recent_eng, prior_eng, floor=10.0), -1.5, 2.5))

    # Forecasted 2-4 week growth rate (%) combining momentum, acceleration, and engagement velocity
    composite_growth = 0.55 * momentum_4w + 0.25 * acceleration + 0.20 * engagement_velocity
    growth_rate_pct = float(np.clip(composite_growth * 100.0, -95.0, 250.0))

    # Confidence based on sample size, 8-week coverage, and signal consistency
    eight_week_posts = recent_4w_posts + prior_4w_posts
    volume_conf = min(1.0, len(cluster_df) / 40.0)
    recency_conf = min(1.0, eight_week_posts / 12.0)
    # Weekly active consistency across last 8 weeks
    active_weeks = sum(
        1 for w in range(8) if ((ages_days >= w * 7) & (ages_days < (w + 1) * 7)).any()
    )
    consistency_conf = active_weeks / 8.0
    trend_confidence = float(
        np.clip(0.35 * volume_conf + 0.35 * recency_conf + 0.30 * consistency_conf, 0.05, 0.99)
    )

    trajectory = _classify_trajectory(
        momentum_4w=momentum_4w,
        acceleration=acceleration,
        engagement_velocity=engagement_velocity,
        growth_rate_pct=growth_rate_pct,
    )

    niche_series = cluster_df["niche"].dropna()
    dominant_niche = str(niche_series.mode().iloc[0]) if not niche_series.empty else "General"
    topic_label = " / ".join(keywords[:3]) if keywords else f"Topic {cluster_id}"

    return TopicForecast(
        cluster_id=cluster_id,
        topic_label=topic_label,
        keywords=keywords,
        dominant_niche=dominant_niche,
        trajectory=trajectory,
        growth_rate_pct=growth_rate_pct,
        trend_confidence=trend_confidence,
        momentum_4w=momentum_4w,
        acceleration=acceleration,
        engagement_velocity=engagement_velocity,
        post_count=int(len(cluster_df)),
        recent_4w_posts=recent_4w_posts,
        prior_4w_posts=prior_4w_posts,
        avg_engagement_rate=avg_eng_rate,
    )


def _cluster_and_forecast(
    filtered_df: pd.DataFrame,
    cutoff_ts: pd.Timestamp,
    n_clusters: int | None = None,
) -> tuple[list[TopicForecast], TfidfVectorizer | None, np.ndarray | None]:
    """Extract TF-IDF features, cluster posts into topics, and forecast each topic."""
    if filtered_df.empty:
        return [], None, None

    docs = filtered_df.apply(_build_post_document, axis=1).tolist()
    non_empty_docs = [d for d in docs if d]
    if not non_empty_docs:
        return [], None, None

    min_df = 2 if len(filtered_df) >= 20 else 1
    vectorizer = TfidfVectorizer(
        ngram_range=(1, 2),
        stop_words="english",
        token_pattern=r"(?u)\b[a-zA-Z][a-zA-Z0-9]{1,}\b",
        min_df=min_df,
        max_features=1200,
    )
    tfidf_matrix = vectorizer.fit_transform(docs)
    feature_names = np.array(vectorizer.get_feature_names_out())

    n_docs = len(filtered_df)
    n_unique_docs = len(set(docs))
    if n_clusters is None:
        target_k = min(20, max(2, n_docs // 35))
    else:
        target_k = n_clusters
    k = max(1, min(target_k, n_unique_docs, tfidf_matrix.shape[1] or 1))

    if k == 1:
        labels = np.zeros(n_docs, dtype=int)
        centroids = np.asarray(tfidf_matrix.mean(axis=0))
    else:
        km = KMeans(n_clusters=k, random_state=42, n_init=10)
        labels = km.fit_predict(tfidf_matrix)
        centroids = km.cluster_centers_

    work = filtered_df.copy()
    work["_cluster_id"] = labels

    forecasts: list[TopicForecast] = []
    valid_centroids: list[np.ndarray] = []

    for cid in sorted(work["_cluster_id"].unique()):
        cluster_df = work[work["_cluster_id"] == cid]
        centroid = centroids[cid]
        top_idx = np.argsort(centroid)[::-1][:6]
        keywords = [str(feature_names[i]) for i in top_idx if centroid[i] > 0]
        if not keywords and len(feature_names) > 0:
            keywords = [str(feature_names[0])]

        forecast = _compute_cluster_forecast(
            cluster_df=cluster_df,
            all_df=work,
            cutoff_ts=cutoff_ts,
            cluster_id=int(cid),
            keywords=keywords,
        )
        forecasts.append(forecast)
        valid_centroids.append(centroid)

    centroid_matrix = np.vstack(valid_centroids) if valid_centroids else None
    return forecasts, vectorizer, centroid_matrix


def get_trending_topics(
    target_keywords: list[str] | str,
    cutoff_date: str | None = None,
    *,
    top_k: int = 5,
    posts_df: pd.DataFrame | None = None,
    posts_path: str | Path | None = None,
) -> dict[str, Any]:
    """Identify trending topics and 2-4 week forecasts matching target_keywords up to cutoff_date.

    Args:
        target_keywords: Keyword(s) or topic phrase(s) to match against discovered topic clusters.
        cutoff_date: Optional ISO date/datetime string. Defaults to latest train split timestamp.
        top_k: Maximum number of matched and overall top trending topics to return.
        posts_df: Optional preloaded posts DataFrame (primarily for testing).
        posts_path: Optional path to posts parquet file.

    Returns:
        Dictionary containing cutoff_date, matched_topics, top_trending_topics, and summary.
    """
    if posts_df is not None:
        df = posts_df.copy()
    else:
        path = Path(posts_path) if posts_path is not None else DEFAULT_POSTS_PATH
        df = pd.read_parquet(path)

    keywords_list = _normalize_keywords(target_keywords)
    filtered_df, cutoff_ts = _parse_cutoff_date(df, cutoff_date)

    forecasts, vectorizer, centroid_matrix = _cluster_and_forecast(filtered_df, cutoff_ts)

    if not forecasts:
        return {
            "cutoff_date": cutoff_ts.isoformat() if pd.notna(cutoff_ts) else None,
            "target_keywords": keywords_list,
            "total_posts_analyzed": 0,
            "matched_topics": [],
            "top_trending_topics": [],
            "summary": {
                "trajectory_counts": {t: 0 for t in VALID_TRAJECTORIES},
                "top_topic": None,
            },
        }

    # Score relevance to target_keywords using TF-IDF cosine similarity + token overlap
    scored_forecasts: list[TopicForecast] = []
    if keywords_list and vectorizer is not None and centroid_matrix is not None:
        query_text = " ".join(_clean_text(k) for k in keywords_list)
        query_vec = vectorizer.transform([query_text]).toarray()
        sims = cosine_similarity(query_vec, centroid_matrix)[0]
        query_tokens = set(query_text.split())

        for idx, fc in enumerate(forecasts):
            topic_tokens = set(" ".join(fc.keywords + [fc.dominant_niche.lower()]).split())
            overlap = (
                len(query_tokens & topic_tokens) / max(len(query_tokens), 1)
                if query_tokens
                else 0.0
            )
            relevance = float(np.clip(0.7 * float(sims[idx]) + 0.3 * overlap, 0.0, 1.0))
            scored_forecasts.append(
                TopicForecast(
                    cluster_id=fc.cluster_id,
                    topic_label=fc.topic_label,
                    keywords=fc.keywords,
                    dominant_niche=fc.dominant_niche,
                    trajectory=fc.trajectory,
                    growth_rate_pct=fc.growth_rate_pct,
                    trend_confidence=fc.trend_confidence,
                    momentum_4w=fc.momentum_4w,
                    acceleration=fc.acceleration,
                    engagement_velocity=fc.engagement_velocity,
                    post_count=fc.post_count,
                    recent_4w_posts=fc.recent_4w_posts,
                    prior_4w_posts=fc.prior_4w_posts,
                    avg_engagement_rate=fc.avg_engagement_rate,
                    relevance_score=relevance,
                )
            )
    else:
        scored_forecasts = forecasts

    matched_sorted = sorted(
        [fc for fc in scored_forecasts if fc.relevance_score > 0.0],
        key=lambda x: (x.relevance_score, x.growth_rate_pct * x.trend_confidence),
        reverse=True,
    )
    if not matched_sorted and keywords_list:
        # Fallback: rank all topics by growth * confidence when no lexical overlap exists
        matched_sorted = sorted(
            scored_forecasts,
            key=lambda x: (x.growth_rate_pct * x.trend_confidence),
            reverse=True,
        )

    top_trending = sorted(
        scored_forecasts,
        key=lambda x: (x.growth_rate_pct * x.trend_confidence, x.recent_4w_posts),
        reverse=True,
    )

    trajectory_counts = {t: 0 for t in VALID_TRAJECTORIES}
    for fc in scored_forecasts:
        trajectory_counts[fc.trajectory] = trajectory_counts.get(fc.trajectory, 0) + 1

    top_topic = top_trending[0].topic_label if top_trending else None

    return {
        "cutoff_date": cutoff_ts.isoformat(),
        "target_keywords": keywords_list,
        "total_posts_analyzed": int(len(filtered_df)),
        "matched_topics": [fc.to_dict() for fc in matched_sorted[:top_k]],
        "top_trending_topics": [fc.to_dict() for fc in top_trending[:top_k]],
        "summary": {
            "trajectory_counts": trajectory_counts,
            "top_topic": top_topic,
        },
    }
