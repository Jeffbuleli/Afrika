# SHINTA Country Situation Report — Guide & Canvas

**Purpose:** reusable brief for every half-month country report delivered under SHINTA Upwork and published (when needed) on Africa Insight.

**Audience of the report:** a client who advises investors. The report is a **country snapshot**, not a newspaper dump.

**Hard rule:** final copy must be **journalistic SHINTA English** (dateline style, no media brands, ASCII hyphens)—via **OpenAI polish** (legacy/thematic) or **desk-written** `articles_en.json` (pillar path, §4b). Raw scrape text is never the final deliverable.

---

## 1. Why we write these reports

The client needs to:

- Understand the country well enough to brief investors with confidence
- See **80–90% of material developments**, not 10–20% buried under trivia
- Track: domestic politics, foreign relations, economic/investment deals, strategic sectors (oil, mining, finance, infrastructure), security/conflicts (parties, sponsors, fronts)

Length is not the problem. **Wrong selection** is the problem.

> If there are 30 important stories and we write only 4–5, we fail.  
> If we write 400 stories including cattle theft and traffic accidents, we also fail.

**Target density:** typically **~25–60** curated, expanded articles per half-month (country-dependent). Prefer fewer strong pieces over a long blotter.

---

## 2. KEEP / DROP filter (investor test)

### KEEP (default yes)

| Theme | What to capture |
|--------|------------------|
| **Politics & Diplomacy** | Cabinet, parliament, ruling/opposition dynamics, elections with national stakes, diplomatic visits, treaties, regional integration, UN/AU/IGAD candidacies, dialogue processes |
| **Economy & Tech** | Oil/gas, mining, major infrastructure, banks/FX/macro, trade & investment partnerships, industrial policy, sanctions that affect capital, strategic SOEs |
| **Security & Humanitarian** | Armed conflict, military ops, force posture, who fights whom and who backs them, strategic sieges/corridors, large displacement/famine as national risk |
| **Justice & Rights** | High-profile political cases, rule-of-law signals that change risk (not routine crime), major regulatory/rights decisions with national impact |
| **Social & Health** | Only when it is **national policy / system / epidemic / labour crisis** with macro or political weight |

### DROP (default no)

- Traffic accidents, fires, drownings  
- Cattle theft / smuggling, charcoal raids, cannabis busts  
- Sexual assault / local murder of ordinary people / routine arrests  
- Sports, lifestyle, celebrity, soft columns without policy substance  
- Non-country geopolitics unless the country is a **direct actor**  
- Pure hospital anecdotes, bar-hour rules, beauty contests, etc.

**Investor test:** *Would an adviser use this sentence when explaining the country to a client?* If no → drop.

---

## 3. Report canvas (fixed structure)

### Header

```text
{Country}, {Mon}. {D}, {YYYY}.
REPORT ON THE SITUATION IN {COUNTRY} FROM {Month} {start} to {end}, {YYYY}
```

Example:

```text
Uganda, Aug. 15, 2026.
REPORT ON THE SITUATION IN UGANDA FROM August 1 to 15, 2026
```

### Sections (always this order; skip empty)

```text
	1.	Politics and Diplomacy
	2.	Economy and Tech.
	3.	Social and Health
	4.	Justice and Rights
	5.	Security and Humanitarian Affairs
```

Use a **tab** before the section number (SHINTA convention).

### Article block

```text
*{Headline In Title Case}
{City}, {Month} {D}, {YYYY} - {lead paragraph…}

{optional 2–4 short follow-up paragraphs: who / what / when / why / investor implication}
```

Rules:

1. Lead **must** start with `City, Month D, YYYY - ` (ASCII hyphen `-` only; never `—` / `–`).  
2. **No** media brand names, reporters, “according to reports”, URLs.  
3. Do **not** invent facts; expand with implications already grounded in the notes.  
4. Prefer **3–5 short paragraphs** on important items; thin one-liners are not enough for flagship stories.  
5. Headline: concise, Title Case, no leading `*` in the model output (file uses `*` as marker).
6. One paragraph is several sentences of the same beat, then a blank line. A follow-up shorter than about twelve words stays in the previous paragraph. Initials (`Alex B. Okello`) stay inside the sentence. Do not ship one sentence per line: justified type then stretches two or three words across the page.
7. A starred title is its own line, with a blank line before it and after it. Never glue it to the last sentence of the article above.
8. The file date is the day after the window (`Country, Nov. 15, 2026.` for 1–14 November). The subtitle keeps the window (`FROM November 1 to 14, 2026`).

### ODT

Body style `Standard` is justified (11pt, line-height about 120%). Title, subtitle, section headings and article titles stay left-aligned and bold. No empty paragraphs.

### Delivery files

| Location | Pattern |
|----------|---------|
| Client file that is opened | `/Users/mac/Documents/SHINTA Upwork/{COUNTRY}/{Country} {Mon}. {D}, {YYYY}.odt` (issue date, year included) |
| Client drafts | `.../{COUNTRY}/DRAFT ALL/{Country} {Month} {D} - REPORT.txt` + `.odt` and pillar drafts |
| Archive | `McBuleliP2P/content/shinta-reports/{COUNTRY}/…` |
| Africa Insight working copy | `Afrika/content/shinta-august/` or period folder |

Leave yearless files from an earlier year untouched (`DRC Nov. 14.odt`, 2025). Paragraph and issue-date rules for the desk path: `McBuleliP2P/docs/shinta-country-fortnight-workflow.md`, section 9.

---

## 4. Workflow (every report)

### 4a. Legacy path (OpenAI polish)

```text
1. Define period + country
2. Collect sources (local quality press / official / wire as needed)
3. Pre-filter KEEP/DROP (human or strict script)
4. OpenAI polish (mandatory) → journalistic EN + sections
5. Human pass: remove remaining trivia, fix wrong country slips, dedupe
6. Assemble TXT → generate ODT
7. Optional: ingest to Africa Insight seed + deploy
```

### 4b. Pillar desk path (Oct 2026+ country fortnights)

Used for DRC/Rwanda Oct 1–14, Sudan/Uganda Oct 1–15, and later cycles when noted in McBuleliP2P.

```text
1. Define period + country
2. For each of the five SHINTA sections (pillar order: Politics → Economy → Social → Justice → Security):
     a. Research the fortnight (web, official sites, curl/JSON-LD where useful)
     b. KEEP/DROP → ~15–20 stories per pillar (often 17)
     c. Write content/shinta-reports/{COUNTRY}/{country}-{pillar}-{period}/articles_en.json
     d. Write matching urls.json (provenance; not in client TXT)
     e. python3 scripts/build-{country}-{pillar}-{period}-desk.py → pillar REPORT
3. python3 scripts/build-{country}-full-{period}-desk.py → merged REPORT (e.g. 85 articles)
4. Human pass: dates, flagship coverage, trivia, cross-pillar dedupe if any
5. Copy TXT + ODT to SHINTA Upwork (+ optional Africa Insight ingest)
```

**Technical runbook (schemas, scripts, checklist):**  
`McBuleliP2P/docs/shinta-country-fortnight-workflow.md`

Step 5 copies the client file as `{Country} {Mon}. {D}, {YYYY}.odt` (issue date, year included). Paragraphs and justified ODT are section 9 of that runbook.

On this path, journalistic English is written **at desk** into `articles_en.json`; build scripts do **not** call OpenAI. Style rules in sections 2–3 and 5 of this guide still apply. OpenAI remains **mandatory** for legacy `polish.jsonl` pipelines and thematic studies (e.g. Kenya–Israel).

### Source notes

- Prefer **high-quality local / regional** sources over tabloid crime feeds.  
- If a site is behind Cloudflare, use a real browser export of the **relevant category only**, then polish with OpenAI.  
- Never pad with low-value stories to look “complete”.

### OpenAI (mandatory style layer)

- Model: from env `OPENAI_TRANSLATE_MODEL` / `OPENAI_MODEL` (currently often `gpt-5.5`).  
- API key: project `.env` (Afrika or McBuleli).  
- **Do not** send `temperature` if the model rejects it.  
- Batch small (e.g. 4–6 items); on HTTP 429, sequential + backoff.  
- System prompt: see [`shinta-openai-system-prompt.txt`](./shinta-openai-system-prompt.txt).  
- Reference scripts: `scripts/polish-uganda-august15-openai.py`, `scripts/curate-uganda-august15-investor.py`.

After OpenAI, still run a **human/investor filter** (models over-keep soft news).

---

## 5. Quality bar (client language, distilled)

| Expectation | Practice |
|-------------|----------|
| Snapshot for investors | Politics, diplomacy, deals, sectors, conflict actors |
| Coverage of important news | Aim for most material events of the period, not a sample |
| Depth over filler | Expand important items; drop daily blotter |
| No incomplete briefs | Missing flagship politics/security makes the client fill gaps alone → errors |
| Journalistic voice | Desk or OpenAI polish + dateline format, always |

Put yourself in the client’s shoes: *what would I need to sound expert on this country this fortnight?*

---

## 6. Pre-delivery checklist

- [ ] Period dates correct in header and all leads  
- [ ] Only ASCII `-` (no em/en dashes)  
- [ ] No outlet / reporter / website names  
- [ ] Sections ordered 1→5; empty sections omitted  
- [ ] Trivia / crime blotter removed  
- [ ] Flagship political, diplomatic, economic, security stories present  
- [ ] Conflict pieces name parties / sponsors when known  
- [ ] OpenAI polish **or** pillar desk `articles_en.json` (not raw scrape)  
- [ ] TXT + ODT written to SHINTA Upwork (+ copies)  
- [ ] Spot-check: first viewport of each section could brief an investor  

---

## 7. Minimal canvas (copy-paste skeleton)

```text
{Country}, {Mon}. {D}, {YYYY}.
REPORT ON THE SITUATION IN {COUNTRY} FROM {Month} {start} to {end}, {YYYY}

	1.	Politics and Diplomacy
*{Headline}
{City}, {Month} {D}, {YYYY} - …

	2.	Economy and Tech.
*{Headline}
{City}, {Month} {D}, {YYYY} - …

	3.	Social and Health
*{Headline}
{City}, {Month} {D}, {YYYY} - …

	4.	Justice and Rights
*{Headline}
{City}, {Month} {D}, {YYYY} - …

	5.	Security and Humanitarian Affairs
*{Headline}
{City}, {Month} {D}, {YYYY} - …
```

---

## 8. Africa Insight publish (optional follow-on)

When the client report is also site content:

1. Copy REPORT into `content/shinta-*`  
2. Ingest EN+FR via existing country ingest scripts (OpenAI translate)  
3. Sync DB + `bash ops/vps/deploy.sh` on `153.75.235.176`  

Site visibility / SEO is a **separate** ops track from report quality; both matter for the partnership.

---

## 9. Document control

| Field | Value |
|-------|--------|
| Owner | Africa Insight / SHINTA production |
| Repo path | `docs/shinta-report-guide.md` |
| Companion prompt | `docs/shinta-openai-system-prompt.txt` |
| Updated | 2026-10-15 |
| Pillar desk runbook | `McBuleliP2P/docs/shinta-country-fortnight-workflow.md` |

When client expectations change, **update this guide first**, then scripts.
