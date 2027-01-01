"""YouTube Data API v3 ingestion with deterministic public-style fallback generator."""

from __future__ import annotations

import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import numpy as np
from dotenv import load_dotenv

try:
    from scripts.schema import NICHES
except ImportError:
    from schema import NICHES  # type: ignore


NICHE_TOPICS: dict[str, dict[str, Any]] = {
    "Skincare/Beauty": {
        "search_query": "skincare routine review India",
        "titles": [
            "Honest Review: Vitamin C Serum for Oily Skin",
            "Budget Hostel Skincare Routine Under ₹500",
            "Best Matte Sunscreen for Humid Indian Summers",
            "3-Step Barrier Repair Routine That Actually Worked",
            "Niacinamide vs Salicylic Acid: Which One Should You Pick?",
            "Testing Viral Korean Lip Tints on Brown Skin",
            "My Morning SPF & Moisturizer Routine for College",
            "Derma-Approved Acne Routine Without Breaking the Bank",
        ],
        "tags": ["skincare", "sunscreen", "beauty", "spf50", "affordableskincare", "collegebeauty"],
    },
    "Tech/Gadgets": {
        "search_query": "budget tech gadgets review India",
        "titles": [
            "Best TWS Earbuds Under ₹2,000 in 2027",
            "30 Days With a Mid-Range Android Flagship",
            "Top 5 Desk Setup Upgrades for Students & Coders",
            "Mechanical Keyboard Buying Guide for Beginners",
            "Is This ₹35,000 Laptop Worth It for Engineering?",
            "Camera Comparison: Budget Phone vs Flagship",
            "Smartwatch Accuracy Test: Steps, HR & Sleep",
            "USB-C Hubs & GaN Chargers You Actually Need",
        ],
        "tags": ["tech", "gadgets", "review", "laptops", "earbuds", "productivity"],
    },
    "Fitness": {
        "search_query": "home workout nutrition India",
        "titles": [
            "20-Minute No-Equipment Hostel Room Workout",
            "High-Protein Vegetarian Indian Meal Prep (100g+ Protein)",
            "How I Fixed My Squat Form in 2 Weeks",
            "Whey Protein vs Plant Protein: Lab Test Breakdown",
            "5K Run Training Plan for Complete Beginners",
            "Post-Workout Recovery Mistakes You Should Stop Making",
            "Push-Pull-Legs Split Explained Simply",
            "Affordable High-Protein Snacks Under ₹50",
        ],
        "tags": ["fitness", "workout", "protein", "nutrition", "running", "calisthenics"],
    },
    "College/Lifestyle": {
        "search_query": "college vlog hostel day in my life India",
        "titles": [
            "A Realistic Day in My Life as an Engineering Student",
            "Hostel Room Makeover on a ₹1,500 Budget",
            "How I Manage Classes, Internships & Gym",
            "Exam Week Survival Kit: Snacks, Notes & Focus",
            "First Solo Train Trip With Friends",
            "What's in My College Backpack 2027",
            "Budget Street Food Tour Near Campus",
            "Packing for Semester Abroad / Internship City",
        ],
        "tags": ["collegelife", "hostelvlog", "dayinmylife", "studentbudget", "lifestyle", "campus"],
    },
    "Finance": {
        "search_query": "personal finance investing students India",
        "titles": [
            "How to Start Investing With ₹500/Month in College",
            "UPI, Credit Cards & Building Credit Score Early",
            "Index Funds vs Flexi-Cap Funds Explained",
            "5 Money Traps Every 20-Year-Old Falls Into",
            "Tax Saving Basics for Your First Internship Stipend",
            "Emergency Fund: How Much Do You Really Need?",
            "Breaking Down My Monthly Student Expense Tracker",
            "FD vs Debt Mutual Funds for Short-Term Goals",
        ],
        "tags": ["personalfinance", "investing", "sip", "studentfinance", "money", "mutualfunds"],
    },
}

FIRST_NAMES = [
    "Aarav", "Ananya", "Rohan", "Diya", "Kabir", "Meera", "Vihaan", "Ishita",
    "Arjun", "Sanya", "Dev", "Neha", "Aditya", "Pooja", "Karan", "Riya",
]
LAST_NAMES = [
    "Sharma", "Verma", "Nair", "Kapoor", "Mehta", "Patel", "Iyer", "Rao",
    "Gupta", "Joshi", "Malhotra", "Kulkarni", "Reddy", "Sen", "Das", "Bhat",
]


def _fetch_live_youtube(api_key: str, creators_per_niche: int = 12, posts_per_creator: int = 22) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Fetch public channel and video metadata using YouTube Data API v3."""
    from googleapiclient.discovery import build

    youtube = build("youtube", "v3", developerKey=api_key, cache_discovery=False)
    creators_raw: list[dict[str, Any]] = []
    posts_raw: list[dict[str, Any]] = []
    seen_channels: set[str] = set()

    for niche in NICHES:
        query = NICHE_TOPICS[niche]["search_query"]
        search_resp = (
            youtube.search()
            .list(q=query, type="channel", part="snippet", maxResults=min(25, creators_per_niche * 2))
            .execute()
        )
        channel_ids = [
            item["snippet"]["channelId"]
            for item in search_resp.get("items", [])
            if item["snippet"]["channelId"] not in seen_channels
        ][:creators_per_niche]

        if not channel_ids:
            continue

        channels_resp = (
            youtube.channels()
            .list(id=",".join(channel_ids), part="snippet,statistics,contentDetails")
            .execute()
        )

        for ch in channels_resp.get("items", []):
            ch_id = ch["id"]
            seen_channels.add(ch_id)
            stats = ch.get("statistics", {})
            snippet = ch.get("snippet", {})
            subs = int(stats.get("subscriberCount", 10_000))
            uploads_playlist = ch.get("contentDetails", {}).get("relatedPlaylists", {}).get("uploads")
            if not uploads_playlist:
                continue

            creators_raw.append(
                {
                    "raw_creator_id": f"yt_{ch_id}",
                    "platform": "youtube",
                    "niche": niche,
                    "country": snippet.get("country", "IN"),
                    "language": snippet.get("defaultLanguage", "en"),
                    "follower_count": subs,
                    "real_name": snippet.get("title", ch_id),
                    "handle": snippet.get("customUrl", f"@{ch_id}"),
                    "email": "",
                    "channel_url": f"https://www.youtube.com/channel/{ch_id}",
                    "data_origin": "youtube_api_v3",
                }
            )

            pl_resp = (
                youtube.playlistItems()
                .list(playlistId=uploads_playlist, part="contentDetails", maxResults=posts_per_creator)
                .execute()
            )
            video_ids = [it["contentDetails"]["videoId"] for it in pl_resp.get("items", [])]
            if not video_ids:
                continue

            vids_resp = (
                youtube.videos()
                .list(id=",".join(video_ids), part="snippet,statistics")
                .execute()
            )
            for vid in vids_resp.get("items", []):
                v_snip = vid.get("snippet", {})
                v_stat = vid.get("statistics", {})
                desc = v_snip.get("description", "")
                posts_raw.append(
                    {
                        "raw_creator_id": f"yt_{ch_id}",
                        "platform": "youtube",
                        "niche": niche,
                        "timestamp": v_snip.get("publishedAt"),
                        "title": v_snip.get("title", ""),
                        "description": desc,
                        "tags": v_snip.get("tags", []),
                        "views": int(v_stat.get("viewCount", 0)),
                        "likes": int(v_stat.get("likeCount", 0)),
                        "comments": int(v_stat.get("commentCount", 0)),
                        "subscriber_count_at_fetch": subs,
                        "is_sponsored": any(k in desc.lower() for k in ("sponsored", "#ad", "paid partnership")),
                    }
                )

    return creators_raw, posts_raw


def generate_youtube_fallback(
    creators_per_niche: int = 13,
    seed: int = 2027,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Generate a realistic deterministic YouTube sample dataset across 5 niches.

    Produces 65 creators (13 per niche) with 20-30 historical posts each.
    Includes synthetic raw PII fields so the anonymization stage is exercised.
    """
    rng = np.random.default_rng(seed)
    creators_raw: list[dict[str, Any]] = []
    posts_raw: list[dict[str, Any]] = []
    base_end = datetime(2026, 12, 15, 12, 0, 0, tzinfo=timezone.utc)

    creator_counter = 0
    for niche in NICHES:
        topic_cfg = NICHE_TOPICS[niche]
        titles = topic_cfg["titles"]
        base_tags = topic_cfg["tags"]

        for _ in range(creators_per_niche):
            creator_counter += 1
            raw_id = f"yt_chan_{creator_counter:03d}"
            fname = FIRST_NAMES[(creator_counter * 3) % len(FIRST_NAMES)]
            lname = LAST_NAMES[(creator_counter * 5) % len(LAST_NAMES)]
            handle = f"@{fname.lower()}{lname.lower()}{creator_counter}"
            real_name = f"{fname} {lname}"
            email = f"{fname.lower()}.{lname.lower()}{creator_counter}@example.com"
            channel_url = f"https://www.youtube.com/{handle}"

            # Realistic log-normal follower distribution (5K to 600K)
            subs = int(np.clip(np.exp(rng.normal(10.8, 1.15)), 4_500, 650_000))
            quality_factor = float(rng.uniform(0.65, 1.45))

            creators_raw.append(
                {
                    "raw_creator_id": raw_id,
                    "platform": "youtube",
                    "niche": niche,
                    "country": "IN",
                    "language": "en" if creator_counter % 4 != 0 else "hi-en",
                    "follower_count": subs,
                    "real_name": real_name,
                    "handle": handle,
                    "email": email,
                    "channel_url": channel_url,
                    "data_origin": "youtube_sample_fallback",
                }
            )

            n_posts = int(rng.integers(20, 31))
            # Chronologically spaced over ~240-330 days
            day_offsets = sorted(rng.choice(range(2, 320), size=n_posts, replace=False), reverse=True)

            for p_idx, days_ago in enumerate(day_offsets):
                ts = base_end - timedelta(days=int(days_ago), hours=int(rng.integers(0, 24)))
                base_title = titles[(p_idx + creator_counter) % len(titles)]
                # Intentionally embed handle/email occasionally to test text scrubbing
                sponsored = bool(rng.random() < 0.14)
                desc = (
                    f"{base_title} — full breakdown and honest thoughts. "
                    f"Follow {handle} or email {email} for collabs. "
                    f"More at {channel_url}."
                )
                if sponsored:
                    desc += " #ad #sponsored"

                # Views scale with subs and creator quality, plus viral spikes
                viral_mult = float(rng.lognormal(mean=0.0, sigma=0.45))
                views = int(max(500, subs * rng.uniform(0.18, 0.55) * quality_factor * viral_mult))
                like_rate = float(rng.uniform(0.032, 0.075))
                comment_rate = float(rng.uniform(0.002, 0.009))
                likes = int(max(10, views * like_rate))
                comments = int(max(1, views * comment_rate))

                chosen_tags = list(rng.choice(base_tags, size=min(4, len(base_tags)), replace=False))
                if sponsored:
                    chosen_tags.append("sponsored")

                posts_raw.append(
                    {
                        "raw_creator_id": raw_id,
                        "platform": "youtube",
                        "niche": niche,
                        "timestamp": ts.isoformat(),
                        "title": base_title,
                        "description": desc,
                        "tags": chosen_tags,
                        "views": views,
                        "likes": likes,
                        "comments": comments,
                        "subscriber_count_at_fetch": subs,
                        "is_sponsored": sponsored,
                    }
                )

    return creators_raw, posts_raw


def fetch_youtube_data(use_fallback: bool = False) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Fetch YouTube creator/post data from API v3 if key is available, else fallback."""
    load_dotenv()
    api_key = os.getenv("YOUTUBE_API_KEY", "").strip()
    if api_key and not use_fallback:
        try:
            creators, posts = _fetch_live_youtube(api_key)
            if creators and posts:
                return creators, posts
        except Exception as exc:
            print(f"[fetch_youtube] API fetch failed ({exc}); falling back to sample dataset.")
    return generate_youtube_fallback()


if __name__ == "__main__":
    c, p = fetch_youtube_data()
    print(f"Fetched {len(c)} YouTube creators and {len(p)} posts.")
