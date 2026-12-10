#!/usr/bin/env python3
"""Pin homepage hero to Sud-Kivu border pair + refresh Uganda slots from seed."""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SEED_PATH = ROOT / "content" / "seed-all.json"
CURATION_PATH = ROOT / "content" / "homepage-curation.json"

HERO = "western-border-logistics-stay-congested-as-south-kivu-displacement-conti-90ac41"
SECOND = "south-kivu-displacement-keeps-western-host-communities-under-shelter-pre-846932"
PINNED = {HERO, SECOND}
UG_SLOTS = (
    "eacop-nears-completion-as-oil-developers-emphasize-environmental-restora-325f81",
    "high-costs-and-information-gaps-slow-solar-uptake-among-farmers",
)
SKIP = PINNED | {"machumbi-hill-sees-four-clashes-in-one-week", *UG_SLOTS}


def row(slot: int, article: dict, image_score: float | None = None) -> dict:
    out = {
        "slot": slot,
        "slug": article["slug"],
        "country": article.get("country"),
        "category": article.get("category"),
        "title_en": article.get("title_en") or (article.get("title") or "")[:120],
        "image": article.get("image"),
    }
    if image_score is not None:
        out["imageScore"] = image_score
    return out


def uganda_slugs(articles: list[dict], limit: int = 2) -> list[str]:
    pool = sorted(
        [
            a
            for a in articles
            if (a.get("country") or "").upper() == "UGANDA"
            and (a.get("image") or "").startswith("/covers/")
            and a["slug"] not in PINNED
        ],
        key=lambda a: a.get("publishedAt") or "",
        reverse=True,
    )
    picked: list[str] = []
    for a in pool:
        img = a.get("image") or ""
        if any(
            x in img
            for x in (
                "Lake_Victoria",
                "Kampala",
                "Uganda",
                "Museveni",
                "Bank_of_Uganda",
            )
        ):
            picked.append(a["slug"])
        if len(picked) >= limit:
            return picked
    for a in pool:
        if a["slug"] not in picked:
            picked.append(a["slug"])
        if len(picked) >= limit:
            break
    return picked


def main() -> None:
    seed = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    by = {a["slug"]: a for a in seed}
    old = json.loads(CURATION_PATH.read_text(encoding="utf-8"))

    for slug in (HERO, SECOND):
        if slug not in by:
            raise SystemExit(f"missing seed article: {slug}")

    ug = [s for s in UG_SLOTS if s in by]
    if len(ug) < 2:
        ug = uganda_slugs(seed, 2)
    if len(ug) < 2:
        raise SystemExit(f"need 2 Uganda articles, found {len(ug)}")

    ordered: list[dict] = [
        row(1, by[HERO], 30.0),
        row(2, by[SECOND], 30.0),
    ]
    used = {HERO, SECOND}

    for slug in ug:
        ordered.append(row(len(ordered) + 1, by[slug]))
        used.add(slug)

    for r in old.get("ordered") or []:
        if len(ordered) >= 20:
            break
        slug = r["slug"]
        if slug in SKIP or slug in used:
            continue
        ordered.append(row(len(ordered) + 1, by[slug], r.get("imageScore")))
        used.add(slug)

    for i, r in enumerate(ordered[:20], 1):
        r["slot"] = i

    out = {
        "hero": HERO,
        "mix": old.get("mix") or {
            "DRC": 8,
            "RWANDA": 6,
            "SUDAN": 3,
            "UGANDA": 2,
            "OTHER": 1,
        },
        "ordered": ordered[:20],
    }
    CURATION_PATH.write_text(
        json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"hero={HERO}")
    print(f"uganda={ug}")
    print(f"slots={len(out['ordered'])}")


if __name__ == "__main__":
    main()