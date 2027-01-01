"""Shared schema, anonymization, and chronological time-split utilities."""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

import pandas as pd

NICHES: list[str] = [
    "Skincare/Beauty",
    "Tech/Gadgets",
    "Fitness",
    "College/Lifestyle",
    "Finance",
]

PII_CREATOR_FIELDS: tuple[str, ...] = (
    "real_name",
    "handle",
    "email",
    "channel_url",
    "profile_url",
    "raw_creator_id",
)

EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
URL_RE = re.compile(r"https?://\S+|www\.\S+", re.IGNORECASE)
HANDLE_RE = re.compile(r"(?<![A-Za-z0-9_])@[A-Za-z0-9_.]{2,30}")


def scrub_pii_text(text: str | None, forbidden_tokens: list[str] | None = None) -> str:
    """Remove emails, URLs, @handles, and known real names/handles from text."""
    if not text:
        return ""
    cleaned = EMAIL_RE.sub("[REDACTED_EMAIL]", str(text))
    cleaned = URL_RE.sub("[REDACTED_URL]", cleaned)
    cleaned = HANDLE_RE.sub("[REDACTED_HANDLE]", cleaned)
    if forbidden_tokens:
        for token in sorted((t for t in forbidden_tokens if t and len(t) >= 3), key=len, reverse=True):
            pattern = re.compile(re.escape(token), re.IGNORECASE)
            cleaned = pattern.sub("[REDACTED_CREATOR]", cleaned)
    return cleaned


def assign_follower_tier(follower_count: int) -> str:
    """Classify creator into transparent follower tiers."""
    if follower_count < 10_000:
        return "nano"
    if follower_count < 100_000:
        return "micro"
    if follower_count < 500_000:
        return "mid"
    return "macro"


def anonymize_dataset(
    creators_raw: list[dict[str, Any]],
    posts_raw: list[dict[str, Any]],
    mapping_path: Path,
) -> tuple[pd.DataFrame, pd.DataFrame, dict[str, dict[str, str]]]:
    """Strip all real names, handles, emails, and URLs; assign Creator_001..N IDs.

    Saves the local-only raw->anonymous mapping to ``mapping_path`` (never
    committed to git or written to data/processed/).
    """
    sorted_creators = sorted(
        creators_raw,
        key=lambda c: (str(c.get("platform", "")), str(c.get("niche", "")), str(c.get("raw_creator_id", ""))),
    )

    raw_to_anon: dict[str, str] = {}
    mapping_records: dict[str, dict[str, str]] = {}
    forbidden_by_raw_id: dict[str, list[str]] = {}
    anon_creators: list[dict[str, Any]] = []

    for idx, creator in enumerate(sorted_creators, start=1):
        anon_id = f"Creator_{idx:03d}"
        raw_id = str(creator["raw_creator_id"])
        raw_to_anon[raw_id] = anon_id

        tokens = [
            str(creator.get("real_name", "")).strip(),
            str(creator.get("handle", "")).strip().lstrip("@").strip(),
            str(creator.get("email", "")).strip(),
            str(creator.get("channel_url", "")).strip(),
            str(creator.get("profile_url", "")).strip(),
        ]
        forbidden_by_raw_id[raw_id] = [t for t in tokens if t]

        mapping_records[anon_id] = {
            "raw_creator_id": raw_id,
            "platform": str(creator.get("platform", "")),
            "real_name": str(creator.get("real_name", "")),
            "handle": str(creator.get("handle", "")),
            "email": str(creator.get("email", "")),
            "channel_url": str(creator.get("channel_url", "")),
        }

        follower_count = int(creator["follower_count"])
        anon_creators.append(
            {
                "creator_id": anon_id,
                "platform": str(creator["platform"]),
                "niche": str(creator["niche"]),
                "country": str(creator.get("country", "IN")),
                "language": str(creator.get("language", "en")),
                "follower_count": follower_count,
                "follower_tier": assign_follower_tier(follower_count),
                "recorded_at_fetch": True,
                "data_origin": str(creator.get("data_origin", "fallback_synthetic")),
            }
        )

    mapping_path.parent.mkdir(parents=True, exist_ok=True)
    with mapping_path.open("w", encoding="utf-8") as f:
        json.dump(mapping_records, f, indent=2, ensure_ascii=False)

    all_forbidden_tokens: list[str] = sorted(
        {t for toks in forbidden_by_raw_id.values() for t in toks if t and len(t) >= 3},
        key=len,
        reverse=True,
    )

    anon_posts: list[dict[str, Any]] = []
    for post_idx, post in enumerate(posts_raw, start=1):
        raw_id = str(post["raw_creator_id"])
        if raw_id not in raw_to_anon:
            continue
        anon_id = raw_to_anon[raw_id]
        tokens = all_forbidden_tokens

        raw_tags = post.get("tags", [])
        if isinstance(raw_tags, str):
            tag_list = [t.strip() for t in raw_tags.split(",") if t.strip()]
        else:
            tag_list = [str(t).strip() for t in raw_tags if str(t).strip()]
        clean_tags = [scrub_pii_text(t, tokens) for t in tag_list]

        anon_posts.append(
            {
                "post_id": f"{anon_id}_P{post_idx:04d}",
                "creator_id": anon_id,
                "platform": str(post["platform"]),
                "niche": str(post["niche"]),
                "timestamp": pd.to_datetime(post["timestamp"], utc=True),
                "title": scrub_pii_text(post.get("title", ""), tokens),
                "description": scrub_pii_text(post.get("description", ""), tokens),
                "tags": json.dumps(clean_tags, ensure_ascii=False),
                "views": int(post.get("views", 0)),
                "likes": int(post.get("likes", 0)),
                "comments": int(post.get("comments", 0)),
                "follower_count": int(post["subscriber_count_at_fetch"]),
                "recorded_at_fetch": True,
                "is_sponsored": bool(post.get("is_sponsored", False)),
            }
        )

    creators_df = pd.DataFrame(anon_creators)
    posts_df = pd.DataFrame(anon_posts)
    return creators_df, posts_df, mapping_records


def apply_time_split(posts_df: pd.DataFrame, train_ratio: float = 0.70) -> pd.DataFrame:
    """Sort each creator's posts chronologically and assign strict 70/30 train/test split."""
    if posts_df.empty:
        df = posts_df.copy()
        df["split"] = pd.Series(dtype="str")
        return df

    df = posts_df.sort_values(["creator_id", "timestamp", "post_id"], ascending=[True, True, True]).reset_index(
        drop=True
    )
    splits: list[str] = []
    for _, group in df.groupby("creator_id", sort=False):
        n = len(group)
        if n == 1:
            n_train = 1
        else:
            n_train = max(1, min(n - 1, round(n * train_ratio)))
        splits.extend(["train"] * n_train + ["test"] * (n - n_train))

    df["split"] = splits
    return df
