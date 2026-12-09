Biryani Blues's headline **4.20★** Delhi NCR brand rating (weighted across 19,199 all-time Google Maps reviews at 55 outlets) hides real outlet-level decay: over the last 12 months (9 Dec 2025 – 9 Dec 2026), average satisfaction across 534 analysed reviews has slipped to **3.99★**, and five outlets are actively sliding with steep negative monthly slopes and rising 1–2 star shares — **Indirapuram** (`-0.41★/mo`, 36.4% 1–2★), **Sector 141 Noida** (`-0.41★/mo`, 21.7% 1–2★), **Saket** (`-0.35★/mo`, 28.6% 1–2★), **Huda Market Sector 56 Gurugram** (`-0.21★/mo`, 21.7% 1–2★), and **Gaur City 1** (`-0.21★/mo`, 30.0% 1–2★). The single biggest theme behind those five sliding outlets is **hygiene** — appearing in **26.7%** of their low-star reviews (raw or sour food, veg/non-veg cross-contamination, dirty packing, and suspected food poisoning), well above the 15.9% NCR-wide hygiene rate (where staff behaviour leads at 27.8%).

---

## Biryani Blues — Delhi NCR Outlet Satisfaction Audit

Single-file, zero-backend HTML dashboard auditing Biryani Blues outlet-level Google Maps reviews across **Delhi (19)**, **Gurugram (20)**, **Noida & Greater Noida (10)**, **Ghaziabad (5)**, and **Faridabad (1)**.

### Open the Dashboard
- Double-click `index.html` directly in your browser (works offline via embedded `data/outlets.json` fallback), **or**
- Serve locally (`npx serve .` or `python3 -m http.server 8000`) to load `data/outlets.json` live via `fetch`.

### Files
- `index.html` — Single-file dark dashboard with 4 tabs (Overview, Outlets, Themes, Evidence), Chart.js via CDN only.
- `data/outlets.json` — All 55 Delhi NCR outlets from `restaurants.biryaniblues.com` with full address, locality, Google Maps URL, all-time rating, total review count, 534 nested 12-month reviews, and computed outlet metrics.
- `scripts/` — Reproducible Node.js collection, analysis, and dashboard build scripts (`1_collect_outlets.mjs`, `2a_fetch_places_and_locator.mjs`, `2b_enrich_apify.mjs`, `3_analyze_and_build_json.mjs`, `4_build_dashboard.mjs`).

### Data Integrity & Methodology
- **100% real Google Maps data, 0 simulated records:** Every outlet was sourced from the official Biryani Blues store locator (`restaurants.biryaniblues.com`) and matched 55/55 to Google Maps. Reviews were pulled from Google Places API, store-locator Google review sync, and newest-review extraction on priority outlets (534 unique reviews from `2025-12-09` to `2026-12-09`, including 126 one- and two-star reviews).
- **Traceability:** Every metric in the dashboard traces directly to stored reviews in `data/outlets.json`. Missing figures or star-only ratings without written text are shown as `n/a`.
- **Deterioration ranking:** Flags the five worst outlets among multi-month samples (≥10 reviews across ≥5 active months) by combining negative monthly rating slope, rising 1–2 star share, and drop below all-time rating.
- **Keyword theme clustering:** Low-star (1–2★) reviews are tagged with explicit regex keyword rules across eight operational themes: *Hygiene*, *Staff behaviour*, *Refund or payment*, *Portion size*, *Late delivery*, *Wrong or missing item*, *Cold food*, and *Packaging leak*.
