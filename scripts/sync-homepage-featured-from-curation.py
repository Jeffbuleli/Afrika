#!/usr/bin/env python3
"""Set seed featured + rank from content/homepage-curation.json (for DB sync on deploy)."""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SEED = ROOT / "content" / "seed-all.json"
CURATION = ROOT / "content" / "homepage-curation.json"


def main() -> None:
    cur = json.loads(CURATION.read_text(encoding="utf-8"))
    ordered = [row["slug"] for row in cur.get("ordered", []) if row.get("slug")]
    if not ordered:
        raise SystemExit("empty curation")

    seed = json.loads(SEED.read_text(encoding="utf-8"))
    by_slug = {a["slug"]: a for a in seed}
    featured_set = set(ordered)

    for a in seed:
        a["featured"] = a["slug"] in featured_set
        if a["featured"]:
            a["rank"] = 1 + ordered.index(a["slug"])
            a["homeSlot"] = 1 + ordered.index(a["slug"])
        elif int(a.get("rank") or 50) < 50:
            a["rank"] = 50

    missing = [s for s in ordered if s not in by_slug]
    if missing:
        print("warn: curation slugs not in seed:", missing[:5], flush=True)

    SEED.write_text(json.dumps(seed, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"featured={len(featured_set)} hero={cur.get('hero')}", flush=True)


if __name__ == "__main__":
    main()