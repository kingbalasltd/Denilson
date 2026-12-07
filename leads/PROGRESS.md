# PROGRESS — Mapa de Oportunidades (Obras Públicas MZ)

Updated: 2026-12-07

## Step 0 — Questions ✅
- Offer: **KingBalas Ltd software** (fleet/truck tracking, equipment & fuel, site/material management)
- Language: **PT + EN** (EN for Chinese/foreign firms)

## Step 1 — Seed data ✅
- All 30 seed rows loaded (`build/build.py`). Row 24 split into its 3 real lots.
- Corrections found while verifying:
  - Row 24 (Cabo Delgado): contractor is **Construção A. Varinda, S.A.** — 3 lots, **9 881 887 579 MT** (not 9,4 mil M). Source: moz24h.co.mz.
  - Row 4: the source spells it "Porto Cargas".
  - Row 23 (N1 Benfica–Zimpeto): no public source names the contractor yet (ANE said contracting in Dec 2026).
  - Row 25 (Nametil–Moma): still at tender stage (tender launched Jul 2026), not awarded → moved to "Concurso".
  - Row 30 (Mutua WTP): award not published anywhere I could find. EIB only shows the supervision tender.
  - Row 17 (Beira coastal protection): still **unconfirmed** — the WB status report and AIAS notice don't name a contractor.

## Step 2 — More projects + contacts ✅ (in progress → see counts at the end)
- **World Bank contract-award API** (search.worldbank.org procnotices, civil works, Mozambique, awarded since 2025): 127 unique awards. Each record names the winning company and, often, the address / phone / email the company itself submitted.
- News additions: Mota-Engil EN104 Nametil–Angoche (in progress); Nampula Mais Estradas tenders; Manica 150 km tender.
- Contacts: company websites (SOGECOA, Mzansi, Maripoma), directories (mozambiqueyp, bizfeira, vivermaputo, zoominfo), World Bank award records.
- Rules applied: no guessed emails; emails of named individuals in WB records skipped; WhatsApp never marked "confirmed" (no company page showed wa.me) — all mobiles are "mobile – WhatsApp unconfirmed".

## Step 3 — Proof screenshots ⏳ running
- `build/proof.js` (Playwright): opens each source, highlights the key text (yellow + red outline), saves `proof/<id>_full.jpg` + `proof/<id>_crop.png` (URL + Maputo time stamped), writes `proof/index.json`.
- PDFs: rendered with pdftoppm and highlighted from pdftotext word boxes.
- Note: full-page shots are saved as **JPEG** (not PNG) to keep the folder small enough to share.

## Step 4 — HTML ⏳
## Step 5 — Messages ⏳
## Step 6 — Final checks ⏳
