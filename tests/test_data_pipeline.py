"""Unit tests for the ENCODE 2027 data ingestion, anonymization, and time-split pipeline."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

import pandas as pd
import pytest

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from scripts.build_dataset import run_pipeline
from scripts.load_instagram import load_instagram_data
from scripts.schema import NICHES, anonymize_dataset, apply_time_split

PROCESSED_DIR = ROOT_DIR / "data" / "processed"
MAPPING_PATH = ROOT_DIR / "data" / "raw" / "mapping_DO_NOT_COMMIT.json"


@pytest.fixture(scope="module")
def built_outputs() -> dict[str, Path]:
    """Ensure processed outputs exist (or build them if missing)."""
    required = [
        PROCESSED_DIR / "creators.parquet",
        PROCESSED_DIR / "posts.parquet",
        PROCESSED_DIR / "simulated_meta.json",
        PROCESSED_DIR / "DATA_SOURCES.md",
        MAPPING_PATH,
    ]
    if not all(p.exists() for p in required):
        return run_pipeline(use_fallback=True)
    return {
        "creators": PROCESSED_DIR / "creators.parquet",
        "posts": PROCESSED_DIR / "posts.parquet",
        "simulated_meta": PROCESSED_DIR / "simulated_meta.json",
        "data_sources": PROCESSED_DIR / "DATA_SOURCES.md",
        "mapping": MAPPING_PATH,
    }


def test_required_outputs_exist_and_non_empty(built_outputs: dict[str, Path]) -> None:
    for name, path in built_outputs.items():
        assert path.exists(), f"Missing output: {name} at {path}"
        assert path.stat().st_size > 0, f"Empty output: {name} at {path}"


def test_gitignore_excludes_mapping_and_env() -> None:
    gitignore = (ROOT_DIR / ".gitignore").read_text(encoding="utf-8")
    assert "mapping_DO_NOT_COMMIT.json" in gitignore or "data/raw/" in gitignore
    assert ".env" in gitignore


def test_creators_and_posts_schema_and_volume(built_outputs: dict[str, Path]) -> None:
    creators = pd.read_parquet(built_outputs["creators"])
    posts = pd.read_parquet(built_outputs["posts"])

    yt_creators = creators[creators["platform"] == "youtube"]
    assert 60 <= len(yt_creators) <= 100
    assert set(creators["niche"].unique()) == set(NICHES)
    assert set(creators["platform"].unique()) == {"youtube", "instagram"}
    assert creators["creator_id"].str.match(r"^Creator_\d{3,}$").all()
    assert creators["recorded_at_fetch"].eq(True).all()
    assert posts["recorded_at_fetch"].eq(True).all()

    post_counts = posts.groupby("creator_id").size()
    assert (post_counts >= 1).all()
    assert (post_counts <= 50).all()


def test_zero_real_names_or_pii_in_processed(built_outputs: dict[str, Path]) -> None:
    mapping = json.loads(built_outputs["mapping"].read_text(encoding="utf-8"))
    creators = pd.read_parquet(built_outputs["creators"])
    posts = pd.read_parquet(built_outputs["posts"])
    sim_meta_text = built_outputs["simulated_meta"].read_text(encoding="utf-8")

    # Ensure no PII columns exist in processed tables
    forbidden_cols = {"real_name", "handle", "email", "channel_url", "profile_url", "raw_creator_id"}
    assert forbidden_cols.isdisjoint(set(creators.columns))
    assert forbidden_cols.isdisjoint(set(posts.columns))

    # Collect all real identifiers from local-only mapping
    sensitive_tokens: list[str] = []
    for entry in mapping.values():
        for key in ("real_name", "handle", "email", "channel_url", "raw_creator_id"):
            val = str(entry.get(key, "")).strip()
            if val:
                sensitive_tokens.append(val)
                if key == "handle":
                    sensitive_tokens.append(val.lstrip("@"))

    # Serialize processed tables to text and verify zero leaks
    creators_blob = creators.to_json(orient="records")
    posts_blob = posts[["creator_id", "title", "description", "tags"]].to_json(orient="records")
    combined_blob = f"{creators_blob}\n{posts_blob}\n{sim_meta_text}".lower()

    for token in sensitive_tokens:
        assert token.lower() not in combined_blob, f"PII leak detected for token: {token}"

    # Verify no raw email or URL patterns remain in post text
    email_re = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
    url_re = re.compile(r"https?://\S+", re.IGNORECASE)
    for text in pd.concat([posts["title"], posts["description"]]):
        assert not email_re.search(str(text)), f"Raw email found in post text: {text}"
        assert not url_re.search(str(text)), f"Raw URL found in post text: {text}"


def test_strict_chronological_time_split_and_no_leakage(built_outputs: dict[str, Path]) -> None:
    creators = pd.read_parquet(built_outputs["creators"])
    posts = pd.read_parquet(built_outputs["posts"])

    assert set(posts["split"].unique()) == {"train", "test"}

    for creator_id, group in posts.groupby("creator_id"):
        group_sorted = group.sort_values(["timestamp", "post_id"])
        train_df = group_sorted[group_sorted["split"] == "train"]
        test_df = group_sorted[group_sorted["split"] == "test"]

        assert len(train_df) >= 1
        if len(group_sorted) >= 2:
            assert len(test_df) >= 1
            expected_train = max(1, min(len(group_sorted) - 1, round(len(group_sorted) * 0.70)))
            assert len(train_df) == expected_train
            assert train_df["timestamp"].max() <= test_df["timestamp"].min()

        # Verify creator summary median views uses ONLY train posts
        creator_row = creators[creators["creator_id"] == creator_id].iloc[0]
        assert float(creator_row["train_median_views"]) == pytest.approx(float(train_df["views"].median()), abs=0.01)


def test_simulated_meta_structure_and_briefs(built_outputs: dict[str, Path]) -> None:
    sim_meta = json.loads(built_outputs["simulated_meta"].read_text(encoding="utf-8"))
    creators = pd.read_parquet(built_outputs["creators"])

    assert "[Simulated]" in sim_meta["disclaimer"]
    assert sim_meta["pricing_formula"]["uses_only_train_split"] is True
    assert len(sim_meta["creator_pricing"]) == len(creators)
    assert all(item["pricing_label"] == "[Simulated]" for item in sim_meta["creator_pricing"])
    assert all(item["estimated_price_inr"] > 0 for item in sim_meta["creator_pricing"])

    briefs = sim_meta["brand_briefs"]
    assert len(briefs) == 5
    titles = [b["title"] for b in briefs]
    assert "Sunscreen for college students, ₹10,00,000 budget" in titles


def test_external_instagram_csv_normalization(tmp_path: Path) -> None:
    csv_path = tmp_path / "ig_sample.csv"
    sample_df = pd.DataFrame(
        [
            {
                "username": "real_ig_star",
                "full_name": "Real Star",
                "followers": 45000,
                "category": "Skincare",
                "caption": "Morning SPF check with @real_ig_star",
                "hashtags": "skincare,spf",
                "views": 18000,
                "likes": 1200,
                "comments": 55,
                "timestamp": "2026-05-01T10:00:00Z",
            },
            {
                "username": "real_ig_star",
                "full_name": "Real Star",
                "followers": 45000,
                "category": "Skincare",
                "caption": "Night routine https://instagram.com/real_ig_star",
                "hashtags": "skincare,routine",
                "views": 22000,
                "likes": 1500,
                "comments": 70,
                "timestamp": "2026-06-01T10:00:00Z",
            },
        ]
    )
    sample_df.to_csv(csv_path, index=False)

    creators_raw, posts_raw = load_instagram_data(dataset_path=csv_path)
    assert len(creators_raw) == 1
    assert len(posts_raw) == 2

    c_df, p_df, _ = anonymize_dataset(creators_raw, posts_raw, tmp_path / "mapping.json")
    p_df = apply_time_split(p_df)
    assert c_df.iloc[0]["creator_id"] == "Creator_001"
    assert c_df.iloc[0]["niche"] == "Skincare/Beauty"
    assert "real_ig_star" not in p_df.to_json()
    assert list(p_df["split"]) == ["train", "test"]
