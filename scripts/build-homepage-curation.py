#!/usr/bin/env python3
"""Build content/homepage-curation.json only (safe during ingest).

Country mix on 20 slots: 40% DRC, 30% Rwanda, 15% Sudan, 10% Uganda, 5% other.
Prefers Sept–Nov 2026 desk stories with strong cover assets.
"""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SEED = ROOT / "content" / "seed-all.json"
OUT = ROOT / "content" / "homepage-curation.json"
PUBLIC = ROOT / "public"

TARGET = 20
SHARES = [
    ("DRC", 0.40),
    ("RWANDA", 0.30),
    ("SUDAN", 0.15),
    ("UGANDA", 0.10),
    ("OTHER", 0.05),
]
PRIORITY_COUNTRIES = {"DRC", "RWANDA", "SUDAN", "UGANDA", "MALI", "DJIBOUTI", "BURKINA"}


def quota(total: int) -> dict[str, int]:
    raw = [(c, total * s) for c, s in SHARES]
    base = {c: int(s // 1) for c, s in raw}
    used = sum(base.values())
    rem = sorted(
        [(c, s - int(s // 1)) for c, s in raw],
        key=lambda x: -x[1],
    )
    i = 0
    while used < total and i < len(rem):
        base[rem[i][0]] += 1
        used += 1
        i += 1
    return base


def image_score(path: str | None, country: str | None = None) -> float:
    if not path or not path.startswith("/covers/"):
        return -50.0
    p = PUBLIC / path.lstrip("/")
    if not p.is_file():
        return -100.0
    name = p.name
    if "UMBRA" in name:
        return -40.0
    score = 0.0
    if name.startswith("1280px-"):
        score += 12
    if "panoramio" in name.lower() or "aerial" in name.lower():
        score += 6
    c = (country or "").upper()
    if c == "DRC" and any(x in name for x in ("Kinshasa", "Goma", "Kivu", "Tshisekedi", "F_lix", "Congo")):
        score += 8
    if c == "RWANDA" and any(x in name for x in ("Kigali", "Kagame", "Rwanda")):
        score += 8
    if c == "SUDAN" and any(x in name for x in ("Khartoum", "Sudan", "PortSudan", "Port_Sudan")):
        score += 8
    if c == "UGANDA" and any(x in name for x in ("Kampala", "Victoria", "Museveni", "Uganda")):
        score += 8
    if c == "UGANDA" and any(x in name for x in ("Tshisekedi", "Sassou", "Kinshasa")):
        score -= 25
    if c == "RWANDA" and "Tshisekedi" in name:
        score -= 20
    if any(
        x in name
        for x in ("Tshisekedi", "Kagame", "Museveni", "Khartoum", "Kigali", "Goma", "Kivu")
    ):
        score += 3
    if "Development_Corporation" in name or "1006.jpg" in name:
        score -= 4
    try:
        size = p.stat().st_size
        if size < 8_000:
            score -= 20
        elif size > 40_000:
            score += 3
    except OSError:
        return -100.0
    return score


def article_score(a: dict) -> float:
    s = image_score(a.get("image"), a.get("country"))
    pub = a.get("publishedAt") or ""
    if pub.startswith("2026-11"):
        s += 8
    elif pub.startswith("2026-10"):
        s += 6
    elif pub.startswith("2026-09"):
        s += 5
    elif pub.startswith("2026-08"):
        s += 2
    cat = a.get("category") or ""
    if cat in {"politique", "securite", "economie"}:
        s += 2
    if a.get("featured"):
        s += 1
    return s


def bucket(country: str | None) -> str:
    c = (country or "").upper()
    if c in {"DRC", "RWANDA", "SUDAN", "UGANDA"}:
        return c
    return "OTHER"


def pick_balanced(pool: list[dict], total: int) -> list[dict]:
    quotas = quota(total)
    by: dict[str, list[dict]] = {c: [] for c, _ in SHARES}
    for a in pool:
        by[bucket(a.get("country"))].append(a)
    for c in by:
        by[c].sort(
            key=lambda x: (article_score(x), x.get("publishedAt") or ""),
            reverse=True,
        )

    order = [c for c, _ in SHARES]
    ptr = {c: 0 for c in order}
    picked: list[dict] = []
    seen: set[str] = set()

    while len(picked) < total:
        progressed = False
        for c in order:
            target = quotas[c]
            have = sum(1 for p in picked if bucket(p.get("country")) == c)
            if have >= target:
                continue
            lst = by[c]
            while ptr[c] < len(lst):
                a = lst[ptr[c]]
                ptr[c] += 1
                if a["slug"] in seen:
                    continue
                picked.append(a)
                seen.add(a["slug"])
                progressed = True
                break
            if len(picked) >= total:
                break
        if not progressed:
            for a in pool:
                if a["slug"] in seen:
                    continue
                picked.append(a)
                seen.add(a["slug"])
                if len(picked) >= total:
                    break
            break
    return picked[:total]


def main() -> None:
    seed = json.loads(SEED.read_text(encoding="utf-8"))
    pool = [
        a
        for a in seed
        if (a.get("country") or "").upper() in PRIORITY_COUNTRIES
        and image_score(a.get("image"), a.get("country")) > 0
    ]
    if len(pool) < TARGET:
        pool = [
            a
            for a in seed
            if image_score(a.get("image"), a.get("country")) > -5
        ]

    chosen = pick_balanced(pool, TARGET)
    if not chosen:
        raise SystemExit("no candidates")

    # Hero = top DRC by score among picks, else global best DRC
    drc = [a for a in chosen if bucket(a.get("country")) == "DRC"]
    if not drc:
        drc = sorted(
            [a for a in pool if bucket(a.get("country")) == "DRC"],
            key=article_score,
            reverse=True,
        )
    if drc:
        hero_art = max(
            drc,
            key=lambda a: (
                image_score(a.get("image"), a.get("country")),
                article_score(a),
            ),
        )
    else:
        hero_art = chosen[0]
    hero = hero_art["slug"]
    ordered_slugs = [hero] + [a["slug"] for a in chosen if a["slug"] != hero]
    ordered_slugs = ordered_slugs[:TARGET]
    by_slug = {a["slug"]: a for a in seed}

    report = {
        "hero": hero,
        "mix": quota(TARGET),
        "ordered": [
            {
                "slot": i + 1,
                "slug": s,
                "country": by_slug[s].get("country"),
                "category": by_slug[s].get("category"),
                "title_en": (by_slug[s].get("title_en") or by_slug[s].get("title") or "")[
                    :90
                ],
                "image": by_slug[s].get("image"),
                "imageScore": round(
                    image_score(by_slug[s].get("image"), by_slug[s].get("country")),
                    1,
                ),
            }
            for i, s in enumerate(ordered_slugs)
            if s in by_slug
        ],
    }
    OUT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"hero": hero, "mix": report["mix"], "slots": len(report["ordered"])}, indent=2))


if __name__ == "__main__":
    main()