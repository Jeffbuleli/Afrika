#!/usr/bin/env python3
"""Ingest a SHINTA country report into Afrika seed-all.json.

French comes from NVIDIA NIM (nemotron-3-nano). Covers are real Wikimedia
Commons photographs: the model names the person or place, then this script
keeps only free, large, non-logo files and downloads a 1600px JPEG.

One lot at a time. Checkpoints live next to the report copy under
content/shinta-nvidia/{lot}/ so a run can resume without retranslating.
"""
from __future__ import annotations

import argparse
import hashlib
import html
import json
import re
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SEED = ROOT / "content" / "seed-all.json"
COVERS = ROOT / "public" / "covers"
WORK = ROOT / "content" / "shinta-nvidia"
MCBULELI_ENV = Path("/Users/mac/Documents/McBuleliP2P/.env")
REPORTS = Path("/Users/mac/Documents/McBuleliP2P/content/shinta-reports")
MODEL = "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning"
INVOKE = "https://integrate.api.nvidia.com/v1/chat/completions"
UA = "AfricaInsightBot/1.0 (editorial covers; hi@mcbuleli.org)"

SECTION_CAT = {
    "Politics and Diplomacy": "politique",
    "Economy and Tech.": "economie",
    "Economy and Tech": "economie",
    "Social and Health": "societe",
    "Justice and Rights": "justice",
    "Security and Humanitarian Affairs": "securite",
}
AUTHOR_BY_CAT = {
    "politique": "amina-kabasele",
    "securite": "amina-kabasele",
    "economie": "jean-marc-okito",
    "societe": "sarah-ndaya",
    "justice": "amina-kabasele",
}
MONTHS = {
    "january": 1, "february": 2, "march": 3, "april": 4, "may": 5, "june": 6,
    "july": 7, "august": 8, "september": 9, "october": 10, "november": 11, "december": 12,
}
FR_MONTH = {
    "janvier": "janvier", "février": "février", "fevrier": "février",
    "mars": "mars", "avril": "avril", "mai": "mai", "juin": "juin",
    "juillet": "juillet", "août": "août", "aout": "août",
    "septembre": "septembre", "octobre": "octobre", "novembre": "novembre",
    "décembre": "décembre", "decembre": "décembre",
    "january": "janvier", "february": "février", "march": "mars", "april": "avril",
    "may": "mai", "june": "juin", "july": "juillet", "august": "août",
    "september": "septembre", "october": "octobre", "november": "novembre",
    "december": "décembre",
}
GAZETTEER = [
    (r"tshisekedi", "Felix Tshisekedi official portrait"),
    (r"joseph kabila|\bkabila\b", "Joseph Kabila portrait"),
    (r"kagame", "Paul Kagame portrait"),
    (r"mukwege", "Denis Mukwege portrait"),
    (r"fayulu", "Martin Fayulu Kinshasa"),
    (r"suminwa", "Judith Suminwa portrait"),
    (r"lourenco|lourenço", "Joao Lourenco portrait"),
    (r"samia|suluhu", "Samia Suluhu Hassan portrait"),
    (r"monusco", "MONUSCO peacekeepers Congo"),
    (r"\bgoma\b", "Goma North Kivu city Lake Kivu"),
    (r"bukavu", "Bukavu South Kivu city"),
    (r"\bbeni\b", "Beni North Kivu street"),
    (r"butembo", "Butembo North Kivu"),
    (r"bunia|ituri", "Bunia Ituri Congo"),
    (r"uvira", "Uvira South Kivu"),
    (r"lubumbashi", "Lubumbashi city"),
    (r"kolwezi|cobalt|copperbelt", "Kolwezi copper cobalt mine"),
    (r"burhan", "Abdel Fattah al-Burhan portrait"),
    (r"hemedti|dagalo", "Mohamed Hamdan Dagalo"),
    (r"khartoum", "Khartoum Sudan city"),
    (r"port sudan", "Port Sudan harbour"),
    (r"kinshasa", "Kinshasa Gombe boulevard"),
    (r"ebola", "Ebola treatment center protective equipment Congo"),
    (r"cholera", "cholera treatment center"),
    (r"measles|vaccin", "vaccination campaign health worker Africa"),
    (r"national assembly|senate|parlement", "Palais du Peuple Kinshasa"),
    (r"washington", "Washington DC White House exterior"),
    (r"doha|qatar", "Doha Qatar skyline"),
    (r"united nations|security council|\bun\b", "United Nations headquarters New York"),
    (r"refugee|displaced|idp|deplac", "displaced persons camp Democratic Republic Congo"),
    (r"school|teacher|education|école", "school classroom Democratic Republic of the Congo"),
    (r"hospital|clinic|hôpital", "hospital ward Democratic Republic of the Congo"),
    (r"court|tribunal|justice", "courthouse Kinshasa"),
    (r"mine|mining|miner", "artisanal mine Democratic Republic of the Congo"),
    (r"military|fardc|army|soldier", "Congolese army soldiers"),
    (r"musanze|volcanoes national", "Volcanoes National Park Rwanda"),
    (r"\bhuye\b|butare", "Huye Butare Rwanda"),
    (r"nyungwe", "Nyungwe forest Rwanda"),
    (r"\bkigali\b", "Kigali Rwanda city centre"),
    (r"rwanda", "Kigali Rwanda city"),
    (r"museveni", "Yoweri Museveni portrait"),
    (r"\bkampala\b", "Kampala Uganda city skyline"),
    (r"uganda", "Kampala Uganda street"),
    (r"entebbe", "Entebbe Uganda"),
]
BAD_FILE = re.compile(
    r"logo|icon|flag[_ ]of|coat[_ ]of[_ ]arms|emblem|seal|diagram|chart|graph|"
    r"signature|stamp|screenshot|locator|map[_ ]of|svg|wordmark|pictogram|"
    r"umbra|grayscale|black[_ ]and[_ ]white|drawing|cartoon|illustration|"
    r"wiktionary|symbol|banner",
    re.I,
)
OFF_TOPIC = (
    "donald trump",
    "white house",
    "oval office",
    "air force one",
    "vladimir putin",
    "putin",
)

LOTS = [
    {
        "id": "drc-sep15",
        "report": REPORTS / "DRC" / "DRC September 15 - REPORT.txt",
        "source": "DRC_September_15_REPORT.txt",
        "country": "DRC",
        "fallback": (2026, 9, 15),
    },
    {
        "id": "drc-sep29",
        "report": REPORTS / "DRC" / "DRC September 29 - REPORT.txt",
        "source": "DRC_September_29_REPORT.txt",
        "country": "DRC",
        "fallback": (2026, 9, 29),
    },
    {
        "id": "drc-oct15",
        "report": REPORTS / "DRC" / "DRC October 14 - REPORT.txt",
        "source": "DRC_October_15_REPORT.txt",
        "country": "DRC",
        "fallback": (2026, 10, 15),
    },
    {
        "id": "drc-oct31",
        "report": REPORTS / "DRC" / "DRC October 31 - REPORT.txt",
        "source": "DRC_October_31_REPORT.txt",
        "country": "DRC",
        "fallback": (2026, 10, 31),
    },
    {
        "id": "drc-nov15",
        "report": REPORTS / "DRC" / "DRC November 15 - REPORT.txt",
        "source": "DRC_November_15_REPORT.txt",
        "country": "DRC",
        "fallback": (2026, 11, 15),
    },
    {
        "id": "drc-nov30",
        "report": REPORTS / "DRC" / "DRC November 30 - REPORT.txt",
        "source": "DRC_November_30_REPORT.txt",
        "country": "DRC",
        "fallback": (2026, 11, 30),
    },
    {
        "id": "rwanda-sep15",
        "report": REPORTS / "RWANDA" / "Rwanda September 15 - REPORT.txt",
        "source": "RWANDA_September_15_REPORT.txt",
        "country": "RWANDA",
        "fallback": (2026, 9, 15),
    },
    {
        "id": "rwanda-sep29",
        "report": REPORTS / "RWANDA" / "Rwanda September 29 - REPORT.txt",
        "source": "RWANDA_September_29_REPORT.txt",
        "country": "RWANDA",
        "fallback": (2026, 9, 29),
    },
    {
        "id": "rwanda-oct15",
        "report": REPORTS / "RWANDA" / "Rwanda October 14 - REPORT.txt",
        "source": "RWANDA_October_15_REPORT.txt",
        "country": "RWANDA",
        "fallback": (2026, 10, 15),
    },
    {
        "id": "rwanda-oct31",
        "report": REPORTS / "RWANDA" / "Rwanda October 31 - REPORT.txt",
        "source": "RWANDA_October_31_REPORT.txt",
        "country": "RWANDA",
        "fallback": (2026, 10, 31),
    },
    {
        "id": "rwanda-nov15",
        "report": REPORTS / "RWANDA" / "Rwanda November 15 - REPORT.txt",
        "source": "RWANDA_November_15_REPORT.txt",
        "country": "RWANDA",
        "fallback": (2026, 11, 15),
    },
    {
        "id": "rwanda-nov30",
        "report": REPORTS / "RWANDA" / "Rwanda November 30 - REPORT.txt",
        "source": "RWANDA_November_30_REPORT.txt",
        "country": "RWANDA",
        "fallback": (2026, 11, 30),
    },
    {
        "id": "sudan-sep15",
        "report": REPORTS / "SUDAN" / "Sudan September 15 - REPORT.txt",
        "source": "SUDAN_September_15_REPORT.txt",
        "country": "SUDAN",
        "fallback": (2026, 9, 15),
    },
    {
        "id": "sudan-sep29",
        "report": REPORTS / "SUDAN" / "Sudan September 29 - REPORT.txt",
        "source": "SUDAN_September_29_REPORT.txt",
        "country": "SUDAN",
        "fallback": (2026, 9, 29),
    },
    {
        "id": "sudan-oct15",
        "report": REPORTS / "SUDAN" / "Sudan October 15 - REPORT.txt",
        "source": "SUDAN_October_15_REPORT.txt",
        "country": "SUDAN",
        "fallback": (2026, 10, 15),
    },
    {
        "id": "sudan-oct31",
        "report": REPORTS / "SUDAN" / "Sudan October 31 - REPORT.txt",
        "source": "SUDAN_October_31_REPORT.txt",
        "country": "SUDAN",
        "fallback": (2026, 10, 31),
    },
    {
        "id": "sudan-nov15",
        "report": REPORTS / "SUDAN" / "Sudan November 15 - REPORT.txt",
        "source": "SUDAN_November_15_REPORT.txt",
        "country": "SUDAN",
        "fallback": (2026, 11, 15),
    },
    {
        "id": "sudan-nov30",
        "report": REPORTS / "SUDAN" / "Sudan November 30 - REPORT.txt",
        "source": "SUDAN_November_30_REPORT.txt",
        "country": "SUDAN",
        "fallback": (2026, 11, 30),
    },
    {
        "id": "uganda-sep15",
        "report": REPORTS / "UGANDA" / "Uganda September 15 - REPORT.txt",
        "source": "UGANDA_September_15_REPORT.txt",
        "country": "UGANDA",
        "fallback": (2026, 9, 15),
    },
    {
        "id": "uganda-sep29",
        "report": REPORTS / "UGANDA" / "Uganda September 29 - REPORT.txt",
        "source": "UGANDA_September_29_REPORT.txt",
        "country": "UGANDA",
        "fallback": (2026, 9, 29),
    },
    {
        "id": "uganda-oct15",
        "report": REPORTS / "UGANDA" / "Uganda October 15 - REPORT.txt",
        "source": "UGANDA_October_15_REPORT.txt",
        "country": "UGANDA",
        "fallback": (2026, 10, 15),
    },
    {
        "id": "uganda-oct31",
        "report": REPORTS / "UGANDA" / "Uganda October 31 - REPORT.txt",
        "source": "UGANDA_October_31_REPORT.txt",
        "country": "UGANDA",
        "fallback": (2026, 10, 31),
    },
    {
        "id": "uganda-nov15",
        "report": REPORTS / "UGANDA" / "Uganda November 15 - REPORT.txt",
        "source": "UGANDA_November_15_REPORT.txt",
        "country": "UGANDA",
        "fallback": (2026, 11, 15),
    },
    {
        "id": "uganda-nov30",
        "report": REPORTS / "UGANDA" / "Uganda November 30 - REPORT.txt",
        "source": "UGANDA_November_30_REPORT.txt",
        "country": "UGANDA",
        "fallback": (2026, 11, 30),
    },
]


def load_dotenv(path: Path) -> dict:
    out: dict = {}
    if not path.exists():
        return out
    for line in path.read_text(errors="ignore").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        out[k.strip()] = v.strip().strip('"').strip("'")
    return out


def nvidia_key() -> str:
    env = {}
    env.update(load_dotenv(ROOT / ".env"))
    env.update(load_dotenv(MCBULELI_ENV))
    key = (env.get("NVIDIA_API_KEY") or "").strip()
    if not key:
        raise SystemExit("NVIDIA_API_KEY missing")
    return key


def hyphenate(text: str) -> str:
    return (
        (text or "")
        .replace("\u2014", "-")
        .replace("\u2013", "-")
        .replace("—", "-")
        .replace("–", "-")
    )


def slugify(title: str) -> str:
    s = unicodedata.normalize("NFKD", title)
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = s.lower()
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    s = re.sub(r"-{2,}", "-", s)
    if len(s) > 72:
        s = s[:72].rstrip("-")
        s = f"{s}-{hashlib.sha1(title.encode()).hexdigest()[:6]}"
    return s or f"article-{hashlib.sha1(title.encode()).hexdigest()[:10]}"


def reading_minutes(body: str) -> int:
    words = len(re.findall(r"\w+", body or ""))
    return max(2, min(12, round(words / 220) or 3))


def parse_dateline_iso(body: str, fallback: tuple[int, int, int]) -> str:
    m = re.search(
        r"(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2})(?:\s*-\s*(\d{1,2}))?,?\s*2026",
        body,
        re.I,
    )
    if m:
        month = MONTHS[m.group(1).lower()]
        day = int(m.group(3) or m.group(2))
        year = 2026
    else:
        year, month, day = fallback
    hour = 8 + (day % 10)
    return datetime(year, month, day, hour, 0, 0, tzinfo=timezone.utc).strftime(
        "%Y-%m-%dT%H:%M:%S.000Z"
    )


def parse_report(text: str, source: str, country: str, fallback: tuple[int, int, int]) -> list[dict]:
    text = hyphenate(text)
    lines = text.splitlines()
    section = "politique"
    articles: list[dict] = []
    i = 0
    while i < len(lines):
        raw = lines[i].strip()
        if raw in ("Conclusion", "By Jeff Buleli") or raw.startswith("By Jeff Buleli"):
            break
        sec = re.match(r"^\d+\.\s*(.+)$", raw.replace("\t", " "))
        if sec:
            section = SECTION_CAT.get(sec.group(1).strip(), section)
            i += 1
            continue
        if raw.startswith("*"):
            title_en = hyphenate(raw[1:].strip())
            i += 1
            paras: list[str] = []
            while i < len(lines):
                nxt = lines[i]
                nxt_raw = nxt.strip()
                if nxt_raw.startswith("*") or re.match(r"^\d+\.\s*", nxt_raw.replace("\t", " ")):
                    break
                if nxt_raw in ("Conclusion", "By Jeff Buleli") or nxt_raw.startswith("By Jeff Buleli"):
                    break
                if nxt_raw.startswith("REPORT ON") or re.match(r"^[A-Z][A-Z]+, (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)", nxt_raw):
                    i += 1
                    continue
                paras.append(hyphenate(nxt.rstrip()))
                i += 1
            while paras and not paras[0].strip():
                paras.pop(0)
            while paras and not paras[-1].strip():
                paras.pop()
            body_en = "\n".join(paras).strip()
            body_en = re.sub(r"\n{3,}", "\n\n", body_en)
            body_en = re.sub(r"([^\n])\n(?!\n)([^\n])", r"\1\n\n\2", body_en)
            first = body_en.split("\n\n", 1)[0].strip()
            excerpt_en = first if len(first) <= 320 else first[:317].rstrip() + "…"
            articles.append(
                {
                    "title_en": title_en,
                    "excerpt_en": excerpt_en,
                    "body_en": body_en,
                    "category": section,
                    "author": AUTHOR_BY_CAT.get(section, "amina-kabasele"),
                    "country": country,
                    "publishedAt": parse_dateline_iso(body_en, fallback),
                    "source": source,
                }
            )
            continue
        i += 1
    return articles


def extract_json(content: str) -> dict:
    content = (content or "").strip()
    content = re.sub(r"^```(?:json)?\s*", "", content)
    content = re.sub(r"\s*```$", "", content)
    start = content.find("{")
    end = content.rfind("}")
    if start < 0 or end <= start:
        raise ValueError("no json object")
    return json.loads(content[start : end + 1])


def openai_chat(system: str, user: str, max_tokens: int) -> str:
    """Fallback desk when NVIDIA returns English or an unusable JSON object."""
    env: dict = {}
    env.update(load_dotenv(ROOT / ".env"))
    env.update(load_dotenv(MCBULELI_ENV))
    key = (env.get("OPENAI_API_KEY") or "").strip()
    if not key:
        raise RuntimeError("OPENAI_API_KEY missing")
    base = (env.get("OPENAI_BASE_URL") or "https://api.openai.com/v1").rstrip("/")
    model = (env.get("OPENAI_TRANSLATE_MODEL") or env.get("OPENAI_MODEL") or "gpt-4o-mini").strip()
    # gpt-5 rejects max_tokens and non-default temperature.
    payloads = [
        {
            "model": model,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            "max_completion_tokens": min(max_tokens, 8000),
        },
        {
            "model": model,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            "max_tokens": min(max_tokens, 8000),
            "temperature": 0.2,
        },
    ]
    last = "openai failed"
    for payload in payloads:
        req = urllib.request.Request(
            f"{base}/chat/completions",
            data=json.dumps(payload).encode(),
            headers={
                "Authorization": f"Bearer {key}",
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=180) as resp:
                body = json.loads(resp.read().decode())
        except urllib.error.HTTPError as exc:
            last = f"HTTP {exc.code} {exc.read()[:240]!r}"
            continue
        content = (body.get("choices") or [{}])[0].get("message", {}).get("content") or ""
        if content.strip():
            return content
        last = "empty openai completion"
    raise RuntimeError(last)


def nvidia_chat(key: str, system: str, user: str, max_tokens: int) -> str:
    payload = {
        "model": MODEL,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        "max_tokens": max_tokens,
        "temperature": 0.3,
        "top_p": 0.9,
        "stream": False,
        "chat_template_kwargs": {"enable_thinking": False},
    }
    data = json.dumps(payload).encode()
    last: Exception | None = None
    for attempt in range(6):
        req = urllib.request.Request(
            INVOKE,
            data=data,
            headers={
                "Authorization": f"Bearer {key}",
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=180) as resp:
                body = json.loads(resp.read().decode())
            content = (body.get("choices") or [{}])[0].get("message", {}).get("content") or ""
            if not content.strip():
                raise RuntimeError("empty completion")
            return content
        except urllib.error.HTTPError as exc:
            detail = exc.read()[:300]
            last = RuntimeError(f"HTTP {exc.code} {detail!r}")
            wait = 8.0 * (attempt + 1)
            if exc.code == 429:
                wait = min(90.0, 15.0 * (attempt + 1))
            time.sleep(wait)
        except Exception as exc:  # noqa: BLE001
            last = exc
            time.sleep(3.0 * (attempt + 1))
    raise RuntimeError(f"nvidia failed: {last}")


def fix_city(city: str) -> str:
    bits = []
    for word in city.split():
        if word.isupper() and len(word) > 3 and word.isalpha():
            bits.append(word.capitalize())
        else:
            bits.append(word)
    return " ".join(bits).strip(" ,")


FR_STOP = {
    "le", "la", "les", "des", "une", "dans", "pour", "avec", "sur", "que", "qui",
    "est", "sont", "par", "aux", "du", "au", "cette", "ces", "pas", "plus",
    "après", "apres", "selon", "entre", "depuis", "vers", "aussi", "comme",
}
EN_STOP = {
    "the", "and", "of", "with", "that", "should", "from", "this", "have",
    "has", "was", "were", "for", "not", "into", "than", "while", "which",
}


def looks_french(text: str) -> bool:
    words = re.findall(r"[A-Za-zÀ-ÿ']+", (text or "").lower())
    fr = sum(1 for w in words if w in FR_STOP)
    en = sum(1 for w in words if w in EN_STOP)
    return fr >= 4 and fr > en


def title_is_french(title: str) -> bool:
    words = [w for w in re.findall(r"[A-Za-zÀ-ÿ]{4,}", title) if w.lower() not in {"avec", "dans", "pour"}]
    if not words:
        return False
    capped = sum(1 for w in words if w[0].isupper())
    return capped / len(words) <= 0.55


def soften_title(title: str, body_en: str) -> str:
    small = {
        "de", "du", "des", "la", "le", "les", "et", "ou", "en", "au", "aux",
        "à", "dans", "sur", "pour", "par", "un", "une", "d'un", "d'une",
    }
    keep = name_tokens(body_en)
    words = title.split()
    out: list[str] = []
    for i, word in enumerate(words):
        bare = re.sub(r"[^A-Za-zÀ-ÿ0-9'-]", "", word)
        if bare.isupper() and 2 <= len(bare) <= 8:
            out.append(word)
            continue
        if fold(bare) in keep and bare[:1].isalpha():
            out.append(bare[:1].upper() + bare[1:])
            continue
        lower = word.lower()
        if i and lower in small:
            out.append(lower)
        elif i and word[:1].isupper() and word[1:].islower():
            out.append(word[:1].lower() + word[1:])
        else:
            out.append(word)
    if out and out[0][:1].islower():
        out[0] = out[0][:1].upper() + out[0][1:]
    return " ".join(out)


def force_dateline(body_fr: str, body_en: str) -> str:
    body_fr = hyphenate(body_fr).strip()
    m = re.search(
        r"^([^,\n]+),\s*(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2})(?:\s*-\s*(\d{1,2}))?,?\s*2026",
        body_en.strip(),
        re.I,
    )
    if not m:
        month_only = re.search(
            r"^([^,\n]+),\s*(January|February|March|April|May|June|July|August|September|October|November|December)\s+2026\s*-\s*",
            body_en.strip(),
            re.I,
        )
        if not month_only:
            return normalize_fr_dateline(body_fr)
        city = fix_city(month_only.group(1).strip())
        month = FR_MONTH[month_only.group(2).lower()]
        rest = re.sub(r"^.*?2026\s*-\s*", "", body_fr, count=1, flags=re.S)
        return f"{city}, en {month} 2026 - {rest.lstrip()}"
    day = int(m.group(3))
    day_end = int(m.group(4)) if m.group(4) else None
    if day == 1 and not day_end:
        day_s = "1er"
    elif day_end:
        day_s = f"{day} au {day_end}"
    else:
        day_s = str(day)
    month = FR_MONTH[m.group(2).lower()]
    city = fix_city(m.group(1).strip())
    rest = re.sub(r"^.*?2026\s*-\s*", "", body_fr, count=1, flags=re.S)
    rest = re.sub(r"^\([^)]{0,120}2026\s*-\s*\)\s*", "", rest)
    lead_in = "du" if day_end else "le"
    return f"{city}, {lead_in} {day_s} {month} 2026 - {rest.lstrip()}"


def normalize_fr_dateline(body: str) -> str:
    body = hyphenate(body).strip()
    day_first = re.match(
        r"^([^,\n]{2,80}),\s*(?:le\s+)?(\d{1,2})(?:er)?\s+([A-Za-zÀ-ÿ]+)\s+2026\s*-\s*(.*)$",
        body,
        re.S,
    )
    month_first = re.match(
        r"^([^,\n]{2,80}),\s*(?:le\s+)?([A-Za-zÀ-ÿ]+)\s+(\d{1,2})(?:er)?,?\s+2026\s*-\s*(.*)$",
        body,
        re.S,
    )
    if day_first:
        city, day, month, rest = day_first.group(1), day_first.group(2), day_first.group(3), day_first.group(4)
    elif month_first:
        city, month, day, rest = month_first.group(1), month_first.group(2), month_first.group(3), month_first.group(4)
    else:
        return body
    month_fr = FR_MONTH.get(month.lower())
    if not month_fr:
        return body
    day_n = int(day)
    day_s = "1er" if day_n == 1 else str(day_n)
    return f"{fix_city(city)}, le {day_s} {month_fr} 2026 - {rest.lstrip()}"


def translate_item(key: str, item: dict) -> dict:
    system = (
        "You are the French desk of Africa Insight, a newsroom. "
        "Translate the English story into natural journalistic French, not word-for-word. "
        "Return one JSON object with keys title, excerpt, body_fr, queries. "
        "queries: array of exactly 2 short English Wikimedia Commons photo searches. "
        "Each query must name the specific person, city, institution or object the article is about "
        "(example: 'Felix Tshisekedi portrait', 'Goma Lake Kivu', 'Palais du Peuple Kinshasa'). "
        "Never use a generic query such as 'Congo landscape' or 'Africa'. "
        "Rules: ASCII hyphen '-' only. Keep personal names, acronyms and figures. "
        "Standard accents: Félix Tshisekedi, João Lourenço. "
        "Keep the city and the day number from the English dateline. "
        "French dateline shape: City, le 3 septembre 2026 - with the month in French. "
        "Write the dateline once. Title in French sentence case. "
        "body_fr keeps paragraph breaks as \\n\\n. No URLs, no outlet names added."
    )
    user = json.dumps(
        {
            "title_en": item["title_en"],
            "body_en": item["body_en"],
        },
        ensure_ascii=False,
    )
    # Long desk notes need room; cap stays far below the model's ceiling.
    max_tokens = 1400 + min(1800, len(item["body_en"]) // 2)
    last: Exception | None = None
    for attempt in range(4):
        try:
            prompt = user
            if attempt:
                prompt += (
                    "\n\nThe previous answer was rejected. "
                    "title and body_fr must be French journalistic prose, not English."
                )
            if attempt < 2:
                raw = nvidia_chat(key, system, prompt, max_tokens)
            else:
                raw = openai_chat(system, prompt, max_tokens)
            parsed = extract_json(raw)
            title = soften_title(hyphenate(str(parsed.get("title") or "")).strip(), item["body_en"])
            body_fr = force_dateline(str(parsed.get("body_fr") or ""), item["body_en"])
            queries = parsed.get("queries") or []
            if not isinstance(queries, list):
                queries = []
            queries = [str(q).strip() for q in queries if str(q).strip()][:2]
            if len(title) < 8 or len(body_fr) < max(80, int(len(item["body_en"]) * 0.45)):
                raise ValueError("translation too short")
            if not looks_french(body_fr) or not looks_french(title + " " + body_fr[:400]):
                raise ValueError("translation still in English")
            has_en_dateline = bool(
                re.search(
                    r"(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}",
                    item["body_en"][:220],
                    re.I,
                )
            )
            if has_en_dateline and (
                "2026" not in body_fr
                or not re.search(
                    r"\b(le|du) \d|\ben (janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre) 2026",
                    body_fr[:240],
                )
            ):
                raise ValueError("dateline missing")
            lead = body_fr.split("\n\n", 1)[0].strip()
            excerpt = lead if len(lead) <= 320 else lead[:317].rstrip() + "…"
            body_fr = body_fr.replace("Felix Tshisekedi", "Félix Tshisekedi")
            title = title.replace("Felix Tshisekedi", "Félix Tshisekedi")
            excerpt = excerpt.replace("Felix Tshisekedi", "Félix Tshisekedi")
            return {
                "title": title,
                "excerpt": excerpt,
                "body_fr": body_fr,
                "queries": queries,
            }
        except Exception as exc:  # noqa: BLE001
            last = exc
            time.sleep(2.0 * (attempt + 1))
    raise RuntimeError(f"translate {item['title_en'][:60]}: {last}")


def meta_value(meta: dict, key: str) -> str:
    raw = ((meta or {}).get(key) or {}).get("value") or ""
    raw = re.sub(r"<[^>]+>", " ", raw)
    raw = html.unescape(raw)
    return re.sub(r"\s+", " ", raw).strip()


def license_ok(name: str) -> bool:
    n = (name or "").lower()
    if not n:
        return False
    if "nc" in n or "noncommercial" in n or "non-commercial" in n:
        return False
    if "copyright" in n or "all rights reserved" in n:
        return False
    return any(
        token in n
        for token in ("public domain", "cc0", "cc by", "cc-by", "attribution")
    )


def wikimedia_search(query: str, limit: int = 8) -> list[dict]:
    params = urllib.parse.urlencode(
        {
            "action": "query",
            "format": "json",
            "generator": "search",
            "gsrsearch": f"filetype:bitmap {query}",
            "gsrlimit": str(limit),
            "gsrnamespace": "6",
            "prop": "imageinfo",
            "iiprop": "url|size|mime|extmetadata",
            "iiurlwidth": "1600",
        }
    )
    req = urllib.request.Request(
        "https://commons.wikimedia.org/w/api.php?" + params,
        headers={"User-Agent": UA},
    )
    with urllib.request.urlopen(req, timeout=40) as resp:
        data = json.loads(resp.read().decode())
    pages = (data.get("query") or {}).get("pages") or {}
    out = []
    for page in pages.values():
        infos = page.get("imageinfo") or []
        if not infos:
            continue
        info = infos[0]
        mime = (info.get("mime") or "").lower()
        if mime not in ("image/jpeg", "image/png", "image/webp"):
            continue
        width = int(info.get("thumbwidth") or info.get("width") or 0)
        orig = int(info.get("width") or 0)
        if width < 1000 and orig < 1200:
            continue
        title = page.get("title") or ""
        if BAD_FILE.search(title):
            continue
        meta = info.get("extmetadata") or {}
        license_name = meta_value(meta, "LicenseShortName")
        if not license_ok(license_name):
            continue
        desc = meta_value(meta, "ImageDescription") or meta_value(meta, "ObjectName")
        if BAD_FILE.search(desc[:180]):
            continue
        thumb = info.get("thumburl") or ""
        if not thumb:
            continue
        out.append(
            {
                "title": title,
                "url": thumb,
                "width": max(width, orig),
                "license": license_name,
                "desc": desc[:280],
            }
        )
    return out


def fold(text: str) -> str:
    text = unicodedata.normalize("NFKD", text or "")
    text = "".join(c for c in text if not unicodedata.combining(c))
    return text.lower()


def tokens(text: str) -> set[str]:
    return set(re.findall(r"[a-z0-9]{4,}", fold(text)))


def name_tokens(body_en: str) -> set[str]:
    found: set[str] = set()
    for match in re.finditer(r"\b[A-Z][a-zà-ÿ]+(?:\s+[A-Z][a-zà-ÿ]+)*", body_en or ""):
        for part in match.group(0).split():
            if len(part) >= 3:
                found.add(fold(part))
    return found


def commons_query(query: str, article_blob: str) -> str:
    del article_blob
    q = unicodedata.normalize("NFKD", query)
    q = "".join(c for c in q if not unicodedata.combining(c))
    drop = {
        "official", "portrait", "dialogue", "presidentiel", "presidential",
        "camp", "design", "framework", "photo", "photograph",
    }
    words = [w for w in q.split() if fold(w) not in drop and not re.search(r"\d", w)]
    if not words:
        words = q.split()
    return " ".join(words[:5])


def score_hit(hit: dict, article_blob: str, query: str) -> float | None:
    file_blob = f"{hit['title']} {hit['desc']}"
    art = article_blob.lower()
    file_l = file_blob.lower()
    if any(w in file_l for w in OFF_TOPIC) and not any(w in art for w in OFF_TOPIC):
        return None
    score = 0.0
    overlap = tokens(query) & tokens(file_blob)
    score += 3.0 * len(overlap)
    score += min(hit["width"], 2000) / 2000.0
    if "portrait" in query.lower() and not any(w in file_l for w in ("portrait", "president", "minister")):
        score -= 0.5
    art_fold = fold(article_blob)
    allowed = {
        "file", "president", "minister", "democratic", "republic", "congo",
        "kinshasa", "goma", "bukavu", "africa", "african", "united", "nations",
        "north", "south", "kivu", "lake", "city", "province", "national",
    }
    for part in re.findall(r"[A-ZÀ-Ý][a-zà-ÿ]{3,}", hit["title"].replace("File:", "")):
        token = fold(part)
        if token in allowed or token in art_fold:
            continue
        score -= 2.5
    return score


def safe_cover_name(title: str) -> str:
    base = title.replace("File:", "").replace(" ", "_")
    base = re.sub(r"[^\w.\-]+", "_", base)
    if len(base) > 90:
        base = base[:90]
    if not base.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
        base += ".jpg"
    return base


def download_cover(url: str, dest: Path) -> bool:
    if dest.exists() and dest.stat().st_size > 20_000:
        return True
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            data = resp.read()
    except Exception:
        return False
    if len(data) < 15_000:
        return False
    if not (data[:3] == b"\xff\xd8\xff" or data[:8] == b"\x89PNG\r\n\x1a\n" or data[:4] == b"RIFF"):
        return False
    dest.write_bytes(data)
    return True


def gazetteer_query(title: str, body: str) -> str | None:
    blob = f"{title} {body[:700]}"
    for pattern, query in GAZETTEER:
        if re.search(pattern, blob, re.I):
            return query
    return None


def choose_cover(item: dict, queries: list[str], usage: dict[str, int]) -> dict:
    blob = f"{item['title_en']} {item['body_en'][:700]}"
    tried: list[str] = []
    for q in queries:
        if q and q not in tried:
            tried.append(q)
    gaz = gazetteer_query(item["title_en"], item["body_en"])
    if gaz and gaz not in tried:
        tried.append(gaz)
    if not tried:
        tried.append("Kinshasa Democratic Republic of the Congo city")
    best: tuple[float, dict, str] | None = None
    pool: list[tuple[float, dict, str]] = []
    for query in tried[:3]:
        try:
            hits = wikimedia_search(commons_query(query, blob))
        except Exception:
            hits = []
        time.sleep(0.35)
        for hit in hits:
            sc = score_hit(hit, blob, query)
            if sc is None:
                continue
            pool.append((sc, hit, query))
        strong = [p for p in pool if p[0] >= 6]
        if strong:
            break
    pool.sort(key=lambda row: (-row[0], usage.get(row[1]["title"], 0)))
    for sc, hit, query in pool:
        if sc < 2.5:
            continue
        if usage.get(hit["title"], 0) >= 2 and len(pool) > 1:
            continue
        best = (sc, hit, query)
        break
    if best is None and pool:
        best = pool[0]
    if best is None:
        return {
            "image": "/covers/1280px-La_Gombe__Kinshasa__RDC.jpg",
            "commons": "",
            "license": "fallback-local",
            "query": tried[0] if tried else "",
            "desc": "Kinshasa, La Gombe",
            "score": 0,
        }
    sc, hit, query = best
    fname = safe_cover_name(hit["title"])
    dest = COVERS / fname
    if not download_cover(hit["url"], dest):
        return {
            "image": "/covers/1280px-La_Gombe__Kinshasa__RDC.jpg",
            "commons": hit["title"],
            "license": "download-failed",
            "query": query,
            "desc": hit["desc"],
            "score": sc,
        }
    usage[hit["title"]] = usage.get(hit["title"], 0) + 1
    alt = hit["desc"] or hit["title"].replace("File:", "")
    alt = re.sub(r"\s+", " ", alt).strip()
    if len(alt) > 180:
        alt = alt[:177].rstrip() + "…"
    return {
        "image": f"/covers/{fname}",
        "commons": hit["title"],
        "license": hit["license"],
        "query": query,
        "desc": alt,
        "score": round(sc, 2),
    }


def load_seed() -> list[dict]:
    return json.loads(SEED.read_text(encoding="utf-8"))


def save_seed(seed: list[dict]) -> None:
    SEED.write_text(json.dumps(seed, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def featured_indexes(articles: list[dict]) -> set[int]:
    want = ["politique", "securite", "economie", "societe"]
    picked: set[int] = set()
    for cat in want:
        for i, art in enumerate(articles):
            if art["category"] == cat:
                picked.add(i)
                break
    return picked


def ingest_lot(lot: dict, key: str, limit: int | None, merge: bool) -> None:
    lot_dir = WORK / lot["id"]
    lot_dir.mkdir(parents=True, exist_ok=True)
    report_text = lot["report"].read_text(encoding="utf-8")
    (lot_dir / "REPORT.txt").write_text(report_text, encoding="utf-8")
    articles = parse_report(report_text, lot["source"], lot["country"], lot["fallback"])
    if limit:
        articles = articles[:limit]
    print(f"LOT {lot['id']} parsed {len(articles)}", flush=True)
    checkpoint_path = lot_dir / "translations.json"
    translated: list[dict | None] = [None] * len(articles)
    if checkpoint_path.exists() and not limit:
        cached = json.loads(checkpoint_path.read_text(encoding="utf-8"))
        if isinstance(cached, list):
            for i, row in enumerate(cached[: len(articles)]):
                if isinstance(row, dict) and row.get("body_fr"):
                    translated[i] = row
            print(
                f"resumed {sum(1 for x in translated if x)}/{len(articles)}",
                flush=True,
            )
    for i, item in enumerate(articles):
        if translated[i]:
            continue
        t0 = time.time()
        translated[i] = translate_item(key, item)
        if not limit:
            checkpoint_path.write_text(
                json.dumps(translated, ensure_ascii=False), encoding="utf-8"
            )
        print(
            f"  fr {i + 1}/{len(articles)} {time.time() - t0:.1f}s {item['title_en'][:70]}",
            flush=True,
        )
        time.sleep(0.4)

    COVERS.mkdir(parents=True, exist_ok=True)
    usage: dict[str, int] = {}
    covers: list[dict] = []
    for i, item in enumerate(articles):
        fr = translated[i] or {}
        cover = choose_cover(item, fr.get("queries") or [], usage)
        covers.append(cover)
        print(
            f"  img {i + 1}/{len(articles)} score={cover['score']} {cover['license']} {cover['image'][-60:]}",
            flush=True,
        )

    seed = load_seed() if merge else []
    used_slugs = {a.get("slug") for a in seed}
    feat = featured_indexes(articles)
    seed_new: list[dict] = []
    audit: list[dict] = []
    for i, item in enumerate(articles):
        fr = translated[i]
        assert fr is not None
        slug = slugify(item["title_en"])
        base = slug
        n = 2
        while slug in used_slugs:
            slug = f"{base}-{n}"
            n += 1
        used_slugs.add(slug)
        cover = covers[i]
        is_feat = i in feat
        art = {
            "slug": slug,
            "category": item["category"],
            "featured": is_feat,
            "rank": 8 if is_feat else 40,
            "publishedAt": item["publishedAt"],
            "image": cover["image"],
            "title": fr["title"],
            "excerpt": fr["excerpt"],
            "title_en": item["title_en"],
            "excerpt_en": item["excerpt_en"],
            "body_en": hyphenate(item["body_en"]),
            "body_fr": fr["body_fr"],
            "readingTimeMinutes": reading_minutes(item["body_en"]),
            "author": item["author"],
            "country": lot["country"],
            "source": lot["source"],
            "coverImageAltFr": fr["title"],
            "coverImageAltEn": cover["desc"] or item["title_en"],
        }
        for k in ("title", "excerpt", "title_en", "excerpt_en", "body_en", "body_fr", "coverImageAltEn", "coverImageAltFr"):
            art[k] = hyphenate(art[k])
        seed_new.append(art)
        audit.append(
            {
                "slug": slug,
                "title_en": item["title_en"],
                "queries": fr.get("queries"),
                "image": cover["image"],
                "commons": cover["commons"],
                "license": cover["license"],
                "query": cover["query"],
                "score": cover["score"],
            }
        )

    (lot_dir / "audit.json").write_text(
        json.dumps(audit, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    fallback_n = sum(1 for row in audit if row["license"] in ("fallback-local", "download-failed"))
    print(
        f"LOT {lot['id']} covers={len(audit)} fallbacks={fallback_n} unique={len({a['image'] for a in seed_new})}",
        flush=True,
    )
    if not merge:
        (lot_dir / "preview.json").write_text(
            json.dumps(seed_new, ensure_ascii=False, indent=2), encoding="utf-8"
        )
        print(f"preview only {lot_dir / 'preview.json'}", flush=True)
        return

    before = len(seed)
    seed = [a for a in seed if a.get("source") != lot["source"]]
    newest = max(a["publishedAt"] for a in seed_new)
    for a in seed:
        if a.get("country") == lot["country"] and str(a.get("source") or "").startswith(lot["country"]):
            if a.get("featured") and (a.get("publishedAt") or "") < newest:
                a["featured"] = False
                a["rank"] = 50
    seed.extend(seed_new)
    save_seed(seed)
    print(
        f"LOT DONE {lot['id']} seed {before} -> {len(seed)} (+{len(seed_new)})",
        flush=True,
    )


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--lot", help="single lot id, e.g. drc-sep15")
    parser.add_argument("--through", default="uganda-nov30", help="last lot id inclusive")
    parser.add_argument("--limit", type=int, default=0)
    parser.add_argument("--no-merge", action="store_true")
    args = parser.parse_args()
    by_id = {lot["id"]: lot for lot in LOTS}
    if args.lot:
        chosen = [by_id[args.lot]]
    else:
        if args.through not in by_id:
            raise SystemExit(f"unknown lot {args.through}")
        chosen = []
        for lot in LOTS:
            chosen.append(lot)
            if lot["id"] == args.through:
                break
    key = nvidia_key()
    for lot in chosen:
        if not lot["report"].exists():
            raise SystemExit(f"missing report {lot['report']}")
        ingest_lot(lot, key, args.limit or None, merge=not args.no_merge)


if __name__ == "__main__":
    main()
