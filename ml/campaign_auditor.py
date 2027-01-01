"""Campaign Auditor agent for creator trust verification and brand fit scoring.

Provides:
1. Suspicious Pattern Detection: Combines Isolation Forest multivariate outlier
   detection, cohort z-scores, and post-level spike/ratio heuristics on
   view-to-like ratio, comment-to-view ratio, view spikes with flat comments,
   and engagement variance.
2. Brand Fit Classifier: Computes TF-IDF cosine similarity and keyword/niche
   alignment between a creator's past posts and a brand's goal, while
   penalizing and flagging any overlap with ``avoid_topics``.
"""

from __future__ import annotations

import json
import re
from functools import lru_cache
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.preprocessing import StandardScaler

ROOT_DIR = Path(__file__).resolve().parent.parent
PROCESSED_DIR = ROOT_DIR / "data" / "processed"
POSTS_PATH = PROCESSED_DIR / "posts.parquet"
CREATORS_PATH = PROCESSED_DIR / "creators.parquet"

_REDACTION_RE = re.compile(r"\[REDACTED_[A-Z_]+\]")
_NON_ALNUM_RE = re.compile(r"[^a-z0-9\s]+")

_STOPWORDS = frozenset(
    {
        "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "has",
        "he", "in", "is", "it", "its", "of", "on", "or", "that", "the", "to",
        "was", "were", "will", "with", "this", "my", "your", "our", "we", "i",
        "you", "they", "them", "dm", "link", "collabs", "collab", "reels",
        "creator", "india",
    }
)


@lru_cache(maxsize=1)
def _load_default_data() -> tuple[pd.DataFrame, pd.DataFrame]:
    """Load and cache the processed posts and creators parquet tables."""
    if not POSTS_PATH.exists():
        raise FileNotFoundError(f"Posts parquet not found at {POSTS_PATH}")
    if not CREATORS_PATH.exists():
        raise FileNotFoundError(f"Creators parquet not found at {CREATORS_PATH}")
    posts = pd.read_parquet(POSTS_PATH)
    creators = pd.read_parquet(CREATORS_PATH)
    return posts, creators


def _parse_tags(raw_tags: Any) -> list[str]:
    """Parse JSON-encoded or comma-separated tags into clean lowercase tokens."""
    if raw_tags is None or (isinstance(raw_tags, float) and np.isnan(raw_tags)):
        return []
    if isinstance(raw_tags, (list, tuple)):
        return [str(t).strip().lower() for t in raw_tags if str(t).strip()]
    text = str(raw_tags).strip()
    if not text:
        return []
    if text.startswith("["):
        try:
            parsed = json.loads(text)
            if isinstance(parsed, list):
                return [str(t).strip().lower() for t in parsed if str(t).strip()]
        except json.JSONDecodeError:
            pass
    return [t.strip().lower() for t in text.split(",") if t.strip()]


def _clean_text(text: str) -> str:
    """Strip redaction placeholders and normalize whitespace."""
    cleaned = _REDACTION_RE.sub(" ", text or "")
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned


def _tokenize(text: str) -> set[str]:
    """Extract informative lowercase alphanumeric tokens."""
    norm = _NON_ALNUM_RE.sub(" ", _clean_text(text).lower())
    return {tok for tok in norm.split() if len(tok) > 1 and tok not in _STOPWORDS}


def _build_creator_post_texts(creator_posts: pd.DataFrame) -> list[str]:
    """Build cleaned text strings for each post of a creator."""
    texts: list[str] = []
    for row in creator_posts.itertuples(index=False):
        tags = " ".join(_parse_tags(getattr(row, "tags", "")))
        niche = str(getattr(row, "niche", "") or "")
        title = _clean_text(str(getattr(row, "title", "") or ""))
        desc = _clean_text(str(getattr(row, "description", "") or ""))
        texts.append(f"{niche} {title} {desc} {tags}".strip())
    return texts


def _compute_creator_feature_table(posts: pd.DataFrame) -> pd.DataFrame:
    """Compute per-creator engagement and anomaly features across all creators."""
    df = posts.copy()
    views = df["views"].astype(float).clip(lower=1.0)
    likes = df["likes"].astype(float).clip(lower=0.0)
    comments = df["comments"].astype(float).clip(lower=0.0)

    df["_like_ratio"] = likes / views
    df["_comment_ratio"] = comments / views
    df["_eng_rate"] = (likes + comments) / views

    records: list[dict[str, Any]] = []
    for cid, grp in df.groupby("creator_id", sort=False):
        med_views = float(np.median(grp["views"].astype(float)))
        max_views = float(np.max(grp["views"].astype(float)))
        mean_lr = float(np.mean(grp["_like_ratio"]))
        std_lr = float(np.std(grp["_like_ratio"], ddof=0))
        mean_cr = float(np.mean(grp["_comment_ratio"]))
        std_cr = float(np.std(grp["_comment_ratio"], ddof=0))
        min_cr = float(np.min(grp["_comment_ratio"]))
        mean_eng = float(np.mean(grp["_eng_rate"]))
        std_eng = float(np.std(grp["_eng_rate"], ddof=0))
        cv_eng = std_eng / max(mean_eng, 1e-6)
        max_view_spike = max_views / max(med_views, 1.0)

        records.append(
            {
                "creator_id": cid,
                "post_count": int(len(grp)),
                "median_views": med_views,
                "max_views": max_views,
                "max_view_spike": max_view_spike,
                "mean_like_ratio": mean_lr,
                "std_like_ratio": std_lr,
                "mean_comment_ratio": mean_cr,
                "std_comment_ratio": std_cr,
                "min_comment_ratio": min_cr,
                "mean_eng_rate": mean_eng,
                "std_eng_rate": std_eng,
                "cv_eng_rate": cv_eng,
                "min_eng_rate": float(np.min(grp["_eng_rate"])),
                "max_eng_rate": float(np.max(grp["_eng_rate"])),
            }
        )

    return pd.DataFrame(records)


def _detect_anomalies(
    creator_id: str,
    posts: pd.DataFrame,
) -> tuple[str, list[str], dict[str, Any]]:
    """Run statistical anomaly detection and return (trust_status, flags, metrics)."""
    feat_df = _compute_creator_feature_table(posts)
    row_match = feat_df[feat_df["creator_id"] == creator_id]
    if row_match.empty:
        raise ValueError(f"Unknown creator_id: {creator_id}")
    c_stats = row_match.iloc[0]

    creator_posts = posts[posts["creator_id"] == creator_id].copy()
    if "timestamp" in creator_posts.columns:
        creator_posts = creator_posts.sort_values("timestamp", ascending=True)

    views = creator_posts["views"].astype(float).clip(lower=1.0)
    likes = creator_posts["likes"].astype(float).clip(lower=0.0)
    comments = creator_posts["comments"].astype(float).clip(lower=0.0)
    like_ratio = likes / views
    comment_ratio = comments / views

    med_views = float(c_stats["median_views"])
    med_comments = float(np.median(comments))

    # Cohort z-scores (guard against tiny cohorts with std == 0)
    def _zscore(col: str, val: float) -> float:
        series = feat_df[col].astype(float)
        std = float(series.std(ddof=0))
        if std < 1e-9 or len(series) < 3:
            return 0.0
        return (val - float(series.mean())) / std

    z_cr = _zscore("mean_comment_ratio", float(c_stats["mean_comment_ratio"]))
    z_lr = _zscore("mean_like_ratio", float(c_stats["mean_like_ratio"]))
    z_cv_eng = _zscore("cv_eng_rate", float(c_stats["cv_eng_rate"]))
    z_spike = _zscore("max_view_spike", float(c_stats["max_view_spike"]))

    # Isolation Forest on cohort engagement profile
    iso_cols = [
        "mean_like_ratio",
        "mean_comment_ratio",
        "min_comment_ratio",
        "cv_eng_rate",
        "max_view_spike",
        "std_comment_ratio",
    ]
    iso_score = 0.0
    iso_outlier = False
    if len(feat_df) >= 5:
        scaler = StandardScaler()
        x_scaled = scaler.fit_transform(feat_df[iso_cols].astype(float))
        iso = IsolationForest(contamination=0.08, random_state=42)
        preds = iso.fit_predict(x_scaled)
        scores = iso.decision_function(x_scaled)
        idx = int(row_match.index[0])
        iso_pred = int(preds[idx])
        iso_score = float(scores[idx])
        iso_outlier = iso_pred == -1

    flags: list[str] = []
    severity = 0

    # 1. Sudden unexplained view spikes with flat/low comments
    recent_n = max(3, min(6, len(creator_posts) // 3 or 1))
    is_spike = views >= 3.0 * max(med_views, 1.0)
    is_flat_comment = (comment_ratio < 0.0015) | (
        (views >= 4.0 * max(med_views, 1.0)) & (comments <= 1.25 * max(med_comments, 1.0))
    )
    spike_flat_mask = is_spike & is_flat_comment
    n_spike_flat = int(spike_flat_mask.sum())

    if n_spike_flat > 0:
        recent_mask = pd.Series(False, index=creator_posts.index)
        recent_mask.iloc[-recent_n:] = True
        n_recent_spike_flat = int((spike_flat_mask & recent_mask).sum())
        max_spike_x = float((views[spike_flat_mask] / max(med_views, 1.0)).max())
        min_spike_cr = float(comment_ratio[spike_flat_mask].min())

        if n_recent_spike_flat >= 2 or (n_spike_flat >= 2 and max_spike_x >= 4.5):
            severity += 3
        elif n_spike_flat >= 2 or max_spike_x >= 5.0:
            severity += 2
        else:
            severity += 1

        scope = f"{n_recent_spike_flat} recent" if n_recent_spike_flat > 0 else f"{n_spike_flat}"
        flags.append(
            f"{scope} post(s) had {max_spike_x:.1f}x median views with flat "
            f"{min_spike_cr * 100:.2f}% comment ratio — something to check"
        )

    # 2. Abnormally low comment-to-view ratio
    mean_cr = float(c_stats["mean_comment_ratio"])
    min_cr = float(c_stats["min_comment_ratio"])
    if mean_cr < 0.001 or z_cr < -2.2:
        severity += 2 if mean_cr < 0.001 else 1
        flags.append(
            f"Low comment-to-view ratio ({mean_cr * 100:.2f}% avg, "
            f"{min_cr * 100:.2f}% min; cohort z={z_cr:.2f})"
        )

    # 3. View-to-like ratio anomalies (either suspiciously hollow views or like-farm pattern)
    mean_lr = float(c_stats["mean_like_ratio"])
    mean_vtl = 1.0 / max(mean_lr, 1e-6)
    if mean_lr < 0.01 or z_lr < -2.2:
        severity += 2 if mean_lr < 0.008 else 1
        flags.append(
            f"High view-to-like ratio ({mean_vtl:.1f}:1, {mean_lr * 100:.2f}% like rate; "
            f"cohort z={z_lr:.2f})"
        )
    elif (mean_lr > 0.14 or z_lr > 2.5) and mean_cr < 0.002:
        severity += 2
        flags.append(
            f"Elevated like rate ({mean_lr * 100:.1f}%, z={z_lr:.2f}) paired with low "
            f"comment ratio ({mean_cr * 100:.2f}%) — possible artificial like inflation"
        )

    # 4. Erratic engagement variance
    cv_eng = float(c_stats["cv_eng_rate"])
    if cv_eng > 0.45 or z_cv_eng > 2.2:
        severity += 2 if (cv_eng > 0.65 or z_cv_eng > 3.0) else 1
        flags.append(
            f"Erratic engagement variance across posts (CV={cv_eng:.2f}, "
            f"cohort z={z_cv_eng:.2f}, range {c_stats['min_eng_rate'] * 100:.1f}%–"
            f"{c_stats['max_eng_rate'] * 100:.1f}%)"
        )

    # 5. Extreme view spike without flat-comment flag (mild caution if isolated)
    max_spike = float(c_stats["max_view_spike"])
    if n_spike_flat == 0 and (max_spike >= 6.0 and z_spike > 2.5):
        severity += 1
        flags.append(
            f"Unusually large view spike ({max_spike:.1f}x median views, cohort z={z_spike:.2f})"
        )

    # 6. Isolation Forest multivariate outlier signal
    if iso_outlier:
        severity += 2 if iso_score < -0.08 else 1
        flags.append(
            f"Multivariate engagement profile flagged as outlier by Isolation Forest "
            f"(score={iso_score:.3f})"
        )

    if severity >= 3:
        trust_status = "suspicious"
    elif severity >= 1:
        trust_status = "caution"
    else:
        trust_status = "verified"

    metrics = {
        "post_count": int(c_stats["post_count"]),
        "median_views": round(med_views, 2),
        "max_view_spike": round(max_spike, 3),
        "mean_like_ratio": round(mean_lr, 6),
        "mean_comment_ratio": round(mean_cr, 6),
        "engagement_cv": round(cv_eng, 4),
        "isolation_forest_score": round(iso_score, 4),
        "z_scores": {
            "comment_ratio": round(z_cr, 3),
            "like_ratio": round(z_lr, 3),
            "engagement_cv": round(z_cv_eng, 3),
            "view_spike": round(z_spike, 3),
        },
    }
    return trust_status, flags, metrics


def _compute_brand_fit(
    creator_id: str,
    brand_goal: str,
    avoid_topics: list[str] | None,
    posts: pd.DataFrame,
) -> tuple[float, str]:
    """Compute TF-IDF + semantic keyword brand fit score and human-readable reason."""
    goal_clean = _clean_text(brand_goal)
    if not goal_clean:
        raise ValueError("brand_goal must be a non-empty string")

    creator_posts = posts[posts["creator_id"] == creator_id]
    if creator_posts.empty:
        raise ValueError(f"Unknown creator_id: {creator_id}")

    # Build corpus across all creators for meaningful IDF weighting
    corpus_ids: list[str] = []
    corpus_docs: list[str] = []
    for cid, grp in posts.groupby("creator_id", sort=False):
        corpus_ids.append(str(cid))
        corpus_docs.append(" ".join(_build_creator_post_texts(grp)))

    creator_idx = corpus_ids.index(creator_id)
    creator_post_texts = _build_creator_post_texts(creator_posts)
    creator_niche = str(creator_posts["niche"].iloc[0])

    # Fit TF-IDF strictly on creator corpus so query/avoid_topics never alter IDF weights
    clean_avoids = [_clean_text(t) for t in (avoid_topics or []) if _clean_text(t)]
    vectorizer = TfidfVectorizer(
        ngram_range=(1, 2),
        stop_words="english",
        min_df=1,
        max_df=1.0,
        sublinear_tf=True,
    )
    corpus_matrix = vectorizer.fit_transform(corpus_docs)
    creator_vec = corpus_matrix[creator_idx]
    goal_vec = vectorizer.transform([goal_clean])[0]
    raw_sim = float(cosine_similarity(creator_vec, goal_vec)[0, 0])

    # Post-level TF-IDF similarity to capture focused campaign alignment
    post_vecs = vectorizer.transform(creator_post_texts)
    post_goal_sims = cosine_similarity(post_vecs, goal_vec).ravel()
    top_k = max(1, min(5, len(post_goal_sims)))
    top_post_sim = float(np.mean(np.sort(post_goal_sims)[-top_k:]))
    aligned_posts = int(np.sum(post_goal_sims >= 0.08))

    # Direct token overlap between brand_goal and creator's niche + posts
    goal_tokens = _tokenize(goal_clean)
    creator_tokens = _tokenize(corpus_docs[creator_idx])
    niche_tokens = _tokenize(creator_niche)
    matched_tokens = sorted(goal_tokens & creator_tokens)
    niche_overlap = len(goal_tokens & niche_tokens) / max(len(goal_tokens), 1)
    token_recall = len(matched_tokens) / max(len(goal_tokens), 1)

    # Combine TF-IDF similarity (corpus-level + top posts) with lexical/niche alignment
    base_score = min(
        1.0,
        0.50 * min(1.0, raw_sim * 3.0)
        + 0.30 * min(1.0, top_post_sim * 2.5)
        + 0.20 * min(1.0, 0.6 * token_recall + 0.4 * niche_overlap),
    )

    # Avoid-topics penalty
    avoid_hits: list[str] = []
    total_penalty = 0.0
    if clean_avoids:
        avoid_vecs = vectorizer.transform(clean_avoids)
        for i, topic in enumerate(clean_avoids):
            topic_vec = avoid_vecs[i]
            topic_post_sims = cosine_similarity(post_vecs, topic_vec).ravel()
            topic_tokens = _tokenize(topic)
            topic_phrase = topic.lower()

            matching_post_count = 0
            for p_text, p_sim in zip(creator_post_texts, topic_post_sims):
                p_lower = p_text.lower()
                p_tokens = _tokenize(p_text)
                if topic_phrase in p_lower or (topic_tokens and topic_tokens.issubset(p_tokens)) or p_sim >= 0.20:
                    matching_post_count += 1

            if matching_post_count > 0:
                hit_ratio = matching_post_count / len(creator_post_texts)
                penalty = min(0.55, 0.20 + 0.50 * hit_ratio)
                total_penalty += penalty
                avoid_hits.append(f"'{topic}' ({matching_post_count} post(s))")

    final_score = round(float(np.clip(base_score - total_penalty, 0.0, 1.0)), 4)

    # Build concise, objective fit_reason
    reason_parts: list[str] = [
        f"Niche '{creator_niche}' ({len(creator_post_texts)} posts analyzed, "
        f"TF-IDF cosine={raw_sim:.3f}, {aligned_posts} aligned post(s))."
    ]
    if matched_tokens:
        reason_parts.append(f"Matched goal keywords: {', '.join(matched_tokens[:6])}.")
    else:
        reason_parts.append("Low direct keyword overlap with brand goal.")

    if avoid_hits:
        reason_parts.append(f"Avoid-topic conflicts detected: {', '.join(avoid_hits)}.")
    elif clean_avoids:
        reason_parts.append("No avoid-topic conflicts detected.")

    return final_score, " ".join(reason_parts)


def audit_creator(
    creator_id: str,
    brand_goal: str,
    avoid_topics: list[str] | None = None,
    *,
    posts_df: pd.DataFrame | None = None,
    creators_df: pd.DataFrame | None = None,
) -> dict[str, Any]:
    """Audit a creator for engagement anomalies and brand fit.

    Args:
        creator_id: Anonymized creator identifier (e.g. ``"Creator_001"``).
        brand_goal: Target campaign objective or product description.
        avoid_topics: Optional list of topics/keywords the brand wants to avoid.
        posts_df: Optional posts DataFrame override (defaults to ``posts.parquet``).
        creators_df: Optional creators DataFrame override (defaults to ``creators.parquet``).

    Returns:
        Dictionary containing ``creator_id``, ``trust_status`` (``"verified"``,
        ``"caution"``, or ``"suspicious"``), ``anomaly_flags``, ``brand_fit_score``,
        ``fit_reason``, and ``metrics``.
    """
    if posts_df is None or creators_df is None:
        default_posts, default_creators = _load_default_data()
        posts = default_posts if posts_df is None else posts_df
        creators = default_creators if creators_df is None else creators_df
    else:
        posts = posts_df
        creators = creators_df

    if creator_id not in set(posts["creator_id"].astype(str)):
        if creator_id not in set(creators["creator_id"].astype(str)):
            raise ValueError(f"Unknown creator_id: {creator_id}")
        raise ValueError(f"No posts found for creator_id: {creator_id}")

    trust_status, anomaly_flags, metrics = _detect_anomalies(creator_id, posts)
    brand_fit_score, fit_reason = _compute_brand_fit(
        creator_id, brand_goal, avoid_topics, posts
    )

    return {
        "creator_id": creator_id,
        "trust_status": trust_status,
        "anomaly_flags": anomaly_flags,
        "brand_fit_score": brand_fit_score,
        "fit_reason": fit_reason,
        "metrics": metrics,
    }
