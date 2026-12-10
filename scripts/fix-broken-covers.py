#!/usr/bin/env python3
"""Replace broken / dark cover paths using audit + country fallbacks."""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SEED = ROOT / "content" / "seed-all.json"
AUDIT = ROOT / "content" / "cover-audit.json"

FALLBACK_BY_COUNTRY: dict[str, str] = {
    "DRC": "/covers/1280px-Chuduku_in_Goma.jpg",
    "RWANDA": "/covers/1280px-An_aerial_of_Kigali_Convention_Center_on_June_19__201_8a0e5f11cc.jpg",
    "SUDAN": "/covers/1280px-Al_Taif__Khartoum__Sudan_-_panoramio.jpg",
    "UGANDA": "/covers/1280px-Lake_Victoria-_Kampala-Uganda_1.jpg",
    "MALI": "/covers/Lake_Kivu.jpg",
    "DJIBOUTI": "/covers/Lake_Kivu.jpg",
    "BURKINA": "/covers/Lake_Kivu.jpg",
}
DEFAULT = "/covers/Lake_Kivu.jpg"


def exists(path: str) -> bool:
    return (ROOT / "public" / path.lstrip("/")).is_file()


def main() -> None:
    if not AUDIT.is_file():
        raise SystemExit("Run scripts/audit-prod-covers.py first")

    audit = json.loads(AUDIT.read_text(encoding="utf-8"))
    broken = {b["image"] for b in audit.get("broken", [])}
    umbra = set(audit.get("umbraPaths") or [])
    bad = broken | umbra

    seed = json.loads(SEED.read_text(encoding="utf-8"))
    changed = 0
    for a in seed:
        img = a.get("image") or ""
        if img not in bad:
            continue
        country = (a.get("country") or "").upper()
        replacement = FALLBACK_BY_COUNTRY.get(country, DEFAULT)
        if not exists(replacement):
            replacement = DEFAULT
        a["image"] = replacement
        title = a.get("title") or a.get("title_en") or "Africa Insight"
        a["coverImageAltFr"] = f"Illustration — {title[:80]}"
        a["coverImageAltEn"] = f"Cover — {(a.get('title_en') or title)[:80]}"
        changed += 1

    SEED.write_text(json.dumps(seed, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"fixed {changed} articles", flush=True)


if __name__ == "__main__":
    main()