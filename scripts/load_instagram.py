"""Public Instagram Influencer CSV/Parquet loader with deterministic fallback."""

from __future__ import annotations

import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from dotenv import load_dotenv

try:
    from scripts.schema import NICHES
except ImportError:
    from schema import NICHES  # type: ignore


IG_CAPTIONS: dict[str, list[str]] = {
    "Skincare/Beauty": [
        "No white cast sunscreen test in peak afternoon sun",
        "GRWM for college fest + sweatproof base routine",
        "2-ingredient lip & cheek tint under ₹399",
        "Nighttime skincare reset after a long week",
    ],
    "Tech/Gadgets": [
        "60-second setup tour: minimalist dorm desk",
        "This tiny MagSafe powerbank saved my commute",
        "3 hidden Android camera settings you should enable",
        "Budget ANC headphones: worth the hype?",
    ],
    "Fitness": [
        "15-min core finisher you can do anywhere",
        "Quick paneer & chickpea high-protein bowl",
        "Upper body dumbbell circuit (3 sets each)",
        "Morning 5K pace check + mobility warm-up",
    ],
    "College/Lifestyle": [
        "Mini vlog: 8 AM lecture to late-night library",
        "Thrifted 3 campus outfits under ₹1,000",
        "My Sunday reset + meal prep for classes",
        "Best quiet cafes with Wi-Fi near university",
    ],
    "Finance": [
        "3 UPI habits that save me ₹3,000 every month",
        "SIP compounding explained in 45 seconds",
        "Student credit card mistakes to avoid",
        "How I split my internship stipend (50/30/20)",
    ],
}

IG_FIRST_NAMES = ["Tara", "Zoya", "Rhea", "Nikhil", "Sahil", "Kavya", "Pranav", "Simran", "Yash", "Aisha"]
IG_LAST_NAMES = ["Bansal", "Chopra", "Desai", "Gill", "Hegde", "Jain", "Khanna", "Menon", "Rathore", "Suri"]


def _normalize_niche(raw_category: str) -> str:
    """Map external dataset category labels into the 5 canonical niches."""
    val = str(raw_category).strip().lower()
    if any(k in val for k in ("skin", "beauty", "makeup", "fashion", "cosmetic")):
        return "Skincare/Beauty"
    if any(k in val for k in ("tech", "gadget", "software", "gaming", "electronic")):
        return "Tech/Gadgets"
    if any(k in val for k in ("fit", "gym", "sport", "health", "yoga")):
        return "Fitness"
    if any(k in val for k in ("financ", "money", "invest", "crypto", "business")):
        return "Finance"
    return "College/Lifestyle"


def _load_external_instagram_file(file_path: Path) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Load and normalize a public Kaggle/HuggingFace Instagram CSV or Parquet file."""
    if file_path.suffix.lower() == ".parquet":
        df = pd.read_parquet(file_path)
    else:
        df = pd.read_csv(file_path)

    df.columns = [c.strip().lower() for c in df.columns]

    def pick_col(candidates: list[str], default: Any = "") -> pd.Series:
        for col in candidates:
            if col in df.columns:
                return df[col]
        return pd.Series([default] * len(df))

    handles = pick_col(["handle", "username", "channel_info", "influencer_name", "creator"])
    names = pick_col(["real_name", "name", "full_name"], default="")
    followers = pd.to_numeric(pick_col(["follower_count", "followers", "subscribers"], default=25000), errors="coerce").fillna(25000)
    categories = pick_col(["niche", "category", "topic"], default="College/Lifestyle")
    captions = pick_col(["title", "caption", "description", "post_text"], default="")
    descriptions = pick_col(["description", "caption", "post_text"], default="")
    tags = pick_col(["tags", "hashtags"], default="")
    views = pd.to_numeric(pick_col(["views", "video_views", "plays", "impressions"], default=15000), errors="coerce").fillna(15000)
    likes = pd.to_numeric(pick_col(["likes", "avg_likes", "like_count"], default=900), errors="coerce").fillna(900)
    comments = pd.to_numeric(pick_col(["comments", "comment_count"], default=45), errors="coerce").fillna(45)
    timestamps = pick_col(["timestamp", "published_at", "posted_at", "date"], default="2026-06-01T12:00:00Z")

    creators_map: dict[str, dict[str, Any]] = {}
    posts_raw: list[dict[str, Any]] = []

    for i in range(len(df)):
        handle = str(handles.iloc[i]).strip() or f"ig_user_{i}"
        raw_id = f"ig_{handle.lstrip('@')}"
        niche = _normalize_niche(str(categories.iloc[i]))
        f_count = int(followers.iloc[i])

        if raw_id not in creators_map:
            creators_map[raw_id] = {
                "raw_creator_id": raw_id,
                "platform": "instagram",
                "niche": niche,
                "country": "IN",
                "language": "en",
                "follower_count": f_count,
                "real_name": str(names.iloc[i]).strip() or handle,
                "handle": handle if handle.startswith("@") else f"@{handle}",
                "email": "",
                "channel_url": f"https://www.instagram.com/{handle.lstrip('@')}/",
                "data_origin": f"instagram_file:{file_path.name}",
            }

        cap = str(captions.iloc[i])
        desc = str(descriptions.iloc[i])
        posts_raw.append(
            {
                "raw_creator_id": raw_id,
                "platform": "instagram",
                "niche": niche,
                "timestamp": str(timestamps.iloc[i]),
                "title": cap[:120],
                "description": desc,
                "tags": str(tags.iloc[i]),
                "views": int(views.iloc[i]),
                "likes": int(likes.iloc[i]),
                "comments": int(comments.iloc[i]),
                "subscriber_count_at_fetch": f_count,
                "is_sponsored": any(k in desc.lower() for k in ("#ad", "paid partnership", "sponsored")),
            }
        )

    return list(creators_map.values()), posts_raw


def generate_instagram_fallback(
    creators_per_niche: int = 4,
    seed: int = 4047,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Generate a realistic deterministic Instagram Reels/Posts fallback dataset."""
    rng = np.random.default_rng(seed)
    creators_raw: list[dict[str, Any]] = []
    posts_raw: list[dict[str, Any]] = []
    base_end = datetime(2026, 12, 15, 18, 0, 0, tzinfo=timezone.utc)

    idx_counter = 0
    for niche in NICHES:
        captions = IG_CAPTIONS[niche]
        for _ in range(creators_per_niche):
            idx_counter += 1
            fname = IG_FIRST_NAMES[(idx_counter * 3) % len(IG_FIRST_NAMES)]
            lname = IG_LAST_NAMES[(idx_counter * 7) % len(IG_LAST_NAMES)]
            raw_id = f"ig_creator_{idx_counter:03d}"
            handle = f"@{fname.lower()}.{lname.lower()}{idx_counter}"
            real_name = f"{fname} {lname}"
            email = f"{fname.lower()}{idx_counter}@igmail.example.com"
            profile_url = f"https://www.instagram.com/{handle.lstrip('@')}/"

            followers = int(np.clip(np.exp(rng.normal(10.5, 1.05)), 5_000, 450_000))
            quality_factor = float(rng.uniform(0.7, 1.4))

            creators_raw.append(
                {
                    "raw_creator_id": raw_id,
                    "platform": "instagram",
                    "niche": niche,
                    "country": "IN",
                    "language": "en",
                    "follower_count": followers,
                    "real_name": real_name,
                    "handle": handle,
                    "email": email,
                    "channel_url": profile_url,
                    "data_origin": "instagram_sample_fallback",
                }
            )

            n_posts = int(rng.integers(20, 26))
            day_offsets = sorted(rng.choice(range(1, 290), size=n_posts, replace=False), reverse=True)

            for p_idx, days_ago in enumerate(day_offsets):
                ts = base_end - timedelta(days=int(days_ago), hours=int(rng.integers(0, 24)))
                cap = captions[(p_idx + idx_counter) % len(captions)]
                sponsored = bool(rng.random() < 0.16)
                desc = f"{cap}. DM {handle} or {email} for collabs. Link: {profile_url}"
                if sponsored:
                    desc += " #ad #paidpartnership"

                viral_mult = float(rng.lognormal(mean=0.05, sigma=0.5))
                views = int(max(800, followers * rng.uniform(0.25, 0.70) * quality_factor * viral_mult))
                likes = int(max(25, views * rng.uniform(0.045, 0.095)))
                comments = int(max(2, views * rng.uniform(0.0025, 0.01)))
                niche_tag = niche.lower().replace("/", "").replace(" ", "")
                tags = [niche_tag, "reels", "india", "creator"]
                if sponsored:
                    tags.append("ad")

                posts_raw.append(
                    {
                        "raw_creator_id": raw_id,
                        "platform": "instagram",
                        "niche": niche,
                        "timestamp": ts.isoformat(),
                        "title": cap,
                        "description": desc,
                        "tags": tags,
                        "views": views,
                        "likes": likes,
                        "comments": comments,
                        "subscriber_count_at_fetch": followers,
                        "is_sponsored": sponsored,
                    }
                )

    return creators_raw, posts_raw


def load_instagram_data(dataset_path: str | Path | None = None) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Load public Instagram dataset if present, else generate deterministic fallback."""
    load_dotenv()
    candidate = dataset_path or os.getenv("INSTAGRAM_DATASET_PATH", "").strip()
    if candidate:
        path = Path(candidate)
        if path.exists():
            return _load_external_instagram_file(path)

    for default_name in ("data/raw/instagram_public.parquet", "data/raw/instagram_public.csv"):
        p = Path(default_name)
        if p.exists():
            return _load_external_instagram_file(p)

    return generate_instagram_fallback()


if __name__ == "__main__":
    c, p = load_instagram_data()
    print(f"Loaded {len(c)} Instagram creators and {len(p)} posts.")
