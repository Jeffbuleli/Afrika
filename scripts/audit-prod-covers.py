#!/usr/bin/env python3
"""Check /covers/* URLs on prod; report 404s and dark/UMBRA paths in seed."""
from __future__ import annotations

import json
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SEED = ROOT / "content" / "seed-all.json"
OUT = ROOT / "content" / "cover-audit.json"
BASE = "https://www.africa-insight.org"


def head(url: str) -> tuple[int | None, str]:
    req = urllib.request.Request(
        url,
        method="HEAD",
        headers={"User-Agent": "AfricaInsightCoverAudit/1.0"},
    )
    try:
        with urllib.request.urlopen(req, timeout=25) as resp:
            return resp.status, resp.headers.get("Content-Type", "")
    except urllib.error.HTTPError as e:
        return e.code, str(e.reason)
    except Exception as e:  # noqa: BLE001
        return None, str(e)[:120]


def main() -> None:
    seed = json.loads(SEED.read_text(encoding="utf-8"))
    by_img: dict[str, list[str]] = {}
    for a in seed:
        img = a.get("image")
        if not img or not str(img).startswith("/covers/"):
            continue
        by_img.setdefault(img, []).append(a["slug"])

    local_missing = [
        img
        for img in by_img
        if not (ROOT / "public" / img.lstrip("/")).is_file()
    ]
    umbra = [img for img in by_img if "UMBRA" in img or "Bahunde" in img and "UMBRA" in img]

    broken: list[dict] = []
    ok = 0
    with ThreadPoolExecutor(max_workers=16) as pool:
        futs = {}
        for img in by_img:
            url = BASE + urllib.parse.quote(img, safe="/")
            futs[pool.submit(head, url)] = img
        for fut in as_completed(futs):
            img = futs[fut]
            status, detail = fut.result()
            if status == 200:
                ok += 1
            else:
                broken.append(
                    {
                        "image": img,
                        "status": status,
                        "detail": detail,
                        "slugSample": by_img[img][:3],
                        "localExists": (ROOT / "public" / img.lstrip("/")).is_file(),
                    }
                )

    featured_missing = []
    for a in seed:
        if not a.get("featured"):
            continue
        img = a.get("image")
        if any(b["image"] == img for b in broken):
            featured_missing.append(a["slug"])

    report = {
        "uniqueCoverPaths": len(by_img),
        "prodOk": ok,
        "prodBroken": len(broken),
        "localMissing": local_missing,
        "umbraPaths": umbra,
        "featuredWithBrokenCover": featured_missing,
        "broken": sorted(broken, key=lambda x: x["image"])[:500],
    }
    OUT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({k: report[k] for k in report if k != "broken"}, indent=2))
    print(f"wrote {OUT}")


if __name__ == "__main__":
    main()