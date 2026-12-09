import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');

const outlets = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'outlets.json'), 'utf8'));

// Escape </script> inside embedded JSON safely
const embeddedJson = JSON.stringify(outlets).replace(/<\/script>/gi, '<\\/script>');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Biryani Blues — Delhi NCR Outlet Satisfaction Audit</title>
  <link rel="icon" href="https://restaurants.biryaniblues.com/files/outlet/fav_icon/93115/Fav_icon_png.png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Playfair+Display:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/chartjs-plugin-annotation@3.0.1/dist/chartjs-plugin-annotation.min.js"></script>
  <style>
    :root {
      /* Biryani Blues Signature Palette: Royal Indigo + Crimson Red + Saffron Gold */
      --bg: #0b0f26;
      --bg-deep: #080b1d;
      --surface: #131838;
      --surface-2: #1a214a;
      --surface-hover: #212a5c;
      --border: #283268;
      --border-soft: #1e2652;
      --border-gold: rgba(244, 185, 66, 0.28);

      --text: #f7f5ef;
      --text-muted: #a9b4d4;
      --text-dim: #7380a8;

      --bb-navy: #212558;
      --bb-crimson: #ca102c;
      --bb-crimson-bright: #f43f5e;
      --bb-crimson-soft: rgba(202, 16, 44, 0.18);
      --bb-saffron: #f4b942;
      --bb-saffron-soft: rgba(244, 185, 66, 0.15);
      --bb-cobalt: #60a5fa;
      --bb-cobalt-soft: rgba(96, 165, 250, 0.15);
      --ok: #22c55e;
      --ok-soft: rgba(34, 197, 94, 0.14);

      --sans: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
      --serif: 'Playfair Display', Georgia, serif;
      --mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;
      --shadow-card: 0 10px 30px rgba(4, 7, 22, 0.38);
    }

    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background:
        radial-gradient(900px 420px at 12% -5%, rgba(202, 16, 44, 0.16), transparent 60%),
        radial-gradient(760px 380px at 88% 0%, rgba(244, 185, 66, 0.11), transparent 58%),
        radial-gradient(1200px 700px at 50% 100%, rgba(33, 37, 88, 0.45), transparent 70%),
        var(--bg);
      background-attachment: fixed;
      color: var(--text);
      font-family: var(--sans);
      font-size: 14px;
      line-height: 1.55;
      -webkit-font-smoothing: antialiased;
    }

    a { color: var(--bb-saffron); text-decoration: none; transition: color 0.15s; }
    a:hover { color: #fde08d; text-decoration: underline; }

    /* Top royal accent ribbon */
    .brand-ribbon {
      height: 4px;
      width: 100%;
      background: linear-gradient(90deg, var(--bb-crimson) 0%, var(--bb-saffron) 50%, #3b82f6 100%);
    }

    .container {
      max-width: 1340px;
      margin: 0 auto;
      padding: 26px 24px 72px;
    }

    /* Header strip */
    .topbar {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 18px;
      padding-bottom: 22px;
      border-bottom: 1px solid var(--border);
    }
    .brand-lockup {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .brand-logo-wrap {
      width: 54px;
      height: 54px;
      border-radius: 14px;
      background: linear-gradient(145deg, #ffffff 0%, #f3efe4 100%);
      border: 2px solid rgba(244, 185, 66, 0.65);
      box-shadow: 0 6px 20px rgba(202, 16, 44, 0.25);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 5px;
      flex-shrink: 0;
      overflow: hidden;
    }
    .brand-logo-wrap img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    .brand-logo-fallback {
      display: none;
      font-family: var(--serif);
      font-weight: 700;
      font-size: 20px;
      color: var(--bb-navy);
      letter-spacing: -0.02em;
    }
    .brand-eyebrow {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.12em;
      color: var(--bb-saffron);
      margin-bottom: 2px;
    }
    .brand-title {
      margin: 0;
      font-family: var(--serif);
      font-size: 26px;
      font-weight: 700;
      letter-spacing: -0.01em;
      color: var(--text);
      line-height: 1.15;
    }
    .subtitle {
      margin: 4px 0 0;
      color: var(--text-muted);
      font-size: 13px;
    }
    .source-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 7px 14px;
      border-radius: 999px;
      background: rgba(19, 24, 56, 0.85);
      border: 1px solid var(--border-gold);
      color: #fde68a;
      font-size: 12px;
      font-weight: 600;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.25);
    }
    .source-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--ok);
      box-shadow: 0 0 8px rgba(34, 197, 94, 0.8);
    }

    /* KPI Strip */
    .kpi-strip {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 15px;
      margin-top: 22px;
    }
    .kpi-card {
      position: relative;
      background: linear-gradient(180deg, rgba(26, 33, 74, 0.72) 0%, rgba(19, 24, 56, 0.96) 100%);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 18px 20px;
      box-shadow: var(--shadow-card);
      overflow: hidden;
    }
    .kpi-card::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 3px;
      background: var(--bb-saffron);
      opacity: 0.9;
    }
    .kpi-card.kpi-crimson::before { background: var(--bb-crimson); }
    .kpi-card.kpi-cobalt::before { background: var(--bb-cobalt); }
    .kpi-card.kpi-indigo::before { background: linear-gradient(90deg, var(--bb-saffron), var(--bb-crimson)); }

    .kpi-label {
      font-size: 11.5px;
      text-transform: uppercase;
      letter-spacing: 0.07em;
      color: var(--text-muted);
      font-weight: 600;
      margin-bottom: 8px;
    }
    .kpi-value {
      font-size: 28px;
      font-weight: 700;
      letter-spacing: -0.02em;
      font-family: var(--mono);
      display: flex;
      align-items: baseline;
      flex-wrap: wrap;
      gap: 8px;
      color: var(--text);
    }
    .kpi-sub {
      margin-top: 6px;
      font-size: 12px;
      color: var(--text-dim);
    }

    /* Pill-segmented Tabs */
    .tabs-wrap {
      margin-top: 26px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid var(--border);
      padding-bottom: 14px;
      gap: 12px;
      flex-wrap: wrap;
    }
    .tabs {
      display: inline-flex;
      gap: 6px;
      background: var(--bg-deep);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 5px;
      overflow-x: auto;
      max-width: 100%;
    }
    .tab-btn {
      background: transparent;
      border: 1px solid transparent;
      border-radius: 8px;
      color: var(--text-muted);
      font-family: var(--sans);
      font-size: 13.5px;
      font-weight: 600;
      padding: 9px 18px;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.16s ease;
    }
    .tab-btn:hover {
      color: var(--text);
      background: rgba(255, 255, 255, 0.04);
    }
    .tab-btn.active {
      color: #fff;
      background: linear-gradient(135deg, var(--bb-crimson) 0%, #9f0c22 100%);
      border-color: rgba(244, 185, 66, 0.35);
      box-shadow: 0 4px 14px rgba(202, 16, 44, 0.35);
    }
    .tab-hint {
      font-size: 12px;
      color: var(--text-dim);
    }

    .tab-panel { display: none; padding-top: 22px; animation: fadeIn 0.2s ease; }
    .tab-panel.active { display: block; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }

    /* Finding banner */
    .finding-banner {
      position: relative;
      background: linear-gradient(135deg, rgba(202, 16, 44, 0.2) 0%, rgba(26, 33, 74, 0.94) 55%, rgba(244, 185, 66, 0.12) 100%);
      border: 1px solid rgba(202, 16, 44, 0.5);
      border-left: 4px solid var(--bb-crimson);
      border-radius: 14px;
      padding: 20px 24px;
      margin-bottom: 22px;
      box-shadow: var(--shadow-card);
    }
    .finding-eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: var(--bb-saffron);
      margin-bottom: 8px;
    }
    .finding-text {
      margin: 0;
      font-size: 15px;
      color: var(--text);
      line-height: 1.65;
    }
    .finding-text strong { color: #fff; }

    /* Cards & Grids */
    .grid-2 {
      display: grid;
      grid-template-columns: 1.35fr 1fr;
      gap: 18px;
    }
    .card {
      background: linear-gradient(180deg, rgba(22, 28, 66, 0.92) 0%, rgba(17, 22, 52, 0.98) 100%);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 22px;
      margin-bottom: 18px;
      box-shadow: var(--shadow-card);
    }
    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      margin-bottom: 16px;
    }
    .card-title {
      margin: 0;
      font-size: 16px;
      font-weight: 700;
      color: var(--text);
      letter-spacing: -0.01em;
    }
    .card-desc {
      margin: 4px 0 0;
      font-size: 12.5px;
      color: var(--text-muted);
    }
    .chart-wrap {
      position: relative;
      height: 360px;
      width: 100%;
    }
    .chart-wrap.tall { height: 400px; }
    .chart-wrap.short { height: 310px; }

    /* Flagged 5 Cards */
    .flagged-grid {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 13px;
      margin-bottom: 22px;
    }
    .flagged-card {
      background: linear-gradient(165deg, rgba(202, 16, 44, 0.14) 0%, rgba(19, 24, 56, 0.96) 52%);
      border: 1px solid rgba(202, 16, 44, 0.42);
      border-radius: 13px;
      padding: 15px 16px;
      display: flex;
      flex-direction: column;
      gap: 9px;
      box-shadow: 0 8px 22px rgba(4, 7, 22, 0.34);
      transition: transform 0.16s ease, border-color 0.16s ease;
    }
    .flagged-card:hover {
      transform: translateY(-2px);
      border-color: rgba(244, 185, 66, 0.6);
    }
    .flagged-rank {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.06em;
      color: var(--bb-saffron);
    }
    .flagged-name {
      font-size: 14.5px;
      font-weight: 700;
      color: var(--text);
      line-height: 1.3;
    }
    .flagged-city {
      font-size: 12px;
      color: var(--text-muted);
      margin-top: 2px;
    }
    .flagged-metrics {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      padding-top: 10px;
      border-top: 1px solid rgba(255, 255, 255, 0.07);
      font-size: 12px;
    }
    .metric-mini-label { color: var(--text-dim); font-size: 11px; }
    .metric-mini-val { font-family: var(--mono); font-weight: 600; color: var(--text); margin-top: 2px; }
    .val-danger { color: #ff6b81; }
    .val-warn { color: var(--bb-saffron); }
    .val-ok { color: #4ade80; }

    /* Pills */
    .pill {
      display: inline-block;
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 600;
      white-space: nowrap;
    }
    .pill-danger { background: var(--bb-crimson-soft); color: #fda4af; border: 1px solid rgba(202, 16, 44, 0.45); }
    .pill-warn { background: var(--bb-saffron-soft); color: #fde68a; border: 1px solid rgba(244, 185, 66, 0.4); }
    .pill-accent { background: var(--bb-cobalt-soft); color: #bfdbfe; border: 1px solid rgba(96, 165, 250, 0.35); }
    .pill-muted { background: var(--surface-2); color: var(--text-muted); border: 1px solid var(--border); }

    /* Table controls */
    .controls {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
      margin-bottom: 16px;
    }
    .input, .select {
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--text);
      border-radius: 9px;
      padding: 9px 13px;
      font-family: var(--sans);
      font-size: 13px;
      outline: none;
      transition: border-color 0.15s;
    }
    .input:focus, .select:focus { border-color: var(--bb-saffron); }
    .input { min-width: 260px; }
    .toggle-btn {
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--text-muted);
      border-radius: 9px;
      padding: 9px 14px;
      font-family: var(--sans);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s;
    }
    .toggle-btn:hover { border-color: rgba(202, 16, 44, 0.5); color: var(--text); }
    .toggle-btn.active {
      background: var(--bb-crimson);
      border-color: rgba(244, 185, 66, 0.45);
      color: #fff;
      box-shadow: 0 4px 12px rgba(202, 16, 44, 0.35);
    }
    .table-count {
      margin-left: auto;
      font-size: 12.5px;
      color: var(--text-muted);
      font-family: var(--mono);
    }

    /* Data Table */
    .table-wrap {
      overflow-x: auto;
      border: 1px solid var(--border);
      border-radius: 14px;
      background: var(--surface);
      box-shadow: var(--shadow-card);
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    th, td {
      padding: 12px 15px;
      text-align: left;
      border-bottom: 1px solid var(--border-soft);
    }
    th {
      background: #101533;
      color: var(--bb-saffron);
      font-weight: 700;
      font-size: 11.5px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      cursor: pointer;
      user-select: none;
      white-space: nowrap;
    }
    th:hover { color: #fde68a; }
    th.sort-asc::after { content: ' ▲'; font-size: 9px; color: #fff; }
    th.sort-desc::after { content: ' ▼'; font-size: 9px; color: #fff; }
    tbody tr { transition: background 0.12s; }
    tbody tr:hover { background: rgba(244, 185, 66, 0.05); }
    tbody tr.row-flagged { background: rgba(202, 16, 44, 0.1); }
    tbody tr.row-flagged:hover { background: rgba(202, 16, 44, 0.17); }
    .num { font-family: var(--mono); text-align: right; white-space: nowrap; }
    th.num { text-align: right; }

    .bar-cell {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 9px;
    }
    .mini-bar {
      width: 60px;
      height: 6px;
      background: var(--bg-deep);
      border-radius: 999px;
      overflow: hidden;
    }
    .mini-bar-fill {
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, var(--bb-saffron), var(--bb-crimson));
    }

    /* Heatmap */
    .heatmap-wrap {
      overflow-x: auto;
      border: 1px solid var(--border);
      border-radius: 12px;
    }
    .heatmap-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }
    .heatmap-table th {
      cursor: default;
      font-size: 11px;
      padding: 11px 8px;
      text-align: center;
    }
    .heatmap-table th:first-child { text-align: left; padding-left: 15px; min-width: 220px; }
    .heatmap-table td {
      padding: 9px 6px;
      text-align: center;
      font-family: var(--mono);
      font-size: 11.5px;
      border: 1px solid var(--border-soft);
    }
    .heatmap-table td:first-child {
      text-align: left;
      padding-left: 15px;
      font-family: var(--sans);
      font-size: 12.5px;
      background: var(--surface);
      white-space: nowrap;
    }

    /* Evidence Cards */
    .evidence-outlet {
      background: linear-gradient(180deg, rgba(22, 28, 66, 0.94) 0%, rgba(16, 21, 51, 0.98) 100%);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 22px;
      margin-bottom: 20px;
      box-shadow: var(--shadow-card);
    }
    .evidence-header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding-bottom: 16px;
      margin-bottom: 16px;
      border-bottom: 1px solid var(--border-soft);
    }
    .evidence-stats {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
    }
    .quote-list {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
      gap: 14px;
    }
    .quote-card {
      background: rgba(11, 15, 38, 0.72);
      border: 1px solid var(--border);
      border-left: 3px solid var(--bb-crimson);
      border-radius: 10px;
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 9px;
    }
    .quote-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
      color: var(--text-muted);
      font-family: var(--mono);
    }
    .quote-stars { color: var(--bb-saffron); font-weight: 600; letter-spacing: 0.04em; }
    .quote-text {
      margin: 0;
      font-size: 13.2px;
      color: var(--text);
      line-height: 1.6;
    }
    .quote-text.empty { color: var(--text-dim); font-style: italic; }
    .quote-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: auto; padding-top: 4px; }

    .footnote {
      margin-top: 32px;
      padding: 18px 20px;
      background: rgba(11, 15, 38, 0.65);
      border: 1px solid var(--border-soft);
      border-radius: 12px;
      font-size: 12px;
      color: var(--text-dim);
      line-height: 1.65;
    }
    .footnote strong { color: var(--text-muted); }
    .footnote code {
      color: var(--bb-saffron);
      background: rgba(244, 185, 66, 0.1);
      padding: 1px 5px;
      border-radius: 4px;
      font-family: var(--mono);
      font-size: 11.5px;
    }

    @media (max-width: 1080px) {
      .kpi-strip { grid-template-columns: repeat(2, 1fr); }
      .flagged-grid { grid-template-columns: repeat(2, 1fr); }
      .grid-2 { grid-template-columns: 1fr; }
    }
    @media (max-width: 640px) {
      .kpi-strip { grid-template-columns: 1fr; }
      .flagged-grid { grid-template-columns: 1fr; }
      .quote-list { grid-template-columns: 1fr; }
      .brand-title { font-size: 21px; }
    }
  </style>
</head>
<body>
  <div class="brand-ribbon"></div>
  <div class="container">
    <header class="topbar">
      <div class="brand-lockup">
        <div class="brand-logo-wrap">
          <img
            src="https://restaurants.biryaniblues.com/files/outlet/logo/93115/logo_1_png.webp"
            alt="Biryani Blues"
            onerror="this.style.display='none';this.nextElementSibling.style.display='block';"
          />
          <span class="brand-logo-fallback">BB</span>
        </div>
        <div>
          <div class="brand-eyebrow">Customer Experience Audit · Delhi NCR</div>
          <h1 class="brand-title">Biryani Blues Outlet Satisfaction</h1>
          <p class="subtitle">Outlet-level Google Maps review audit across Delhi, Gurugram, Noida, Ghaziabad &amp; Faridabad</p>
        </div>
      </div>
      <div class="source-pill" id="source-pill"><span class="source-dot"></span>100% real Google Maps reviews · 0 simulated records</div>
    </header>

    <section class="kpi-strip">
      <div class="kpi-card">
        <div class="kpi-label">Brand Rating (Delhi NCR)</div>
        <div class="kpi-value" id="kpi-brand-rating">—</div>
        <div class="kpi-sub" id="kpi-brand-sub">—</div>
      </div>
      <div class="kpi-card kpi-cobalt">
        <div class="kpi-label">NCR Outlets Audited</div>
        <div class="kpi-value" id="kpi-outlets">—</div>
        <div class="kpi-sub" id="kpi-outlets-sub">—</div>
      </div>
      <div class="kpi-card kpi-crimson">
        <div class="kpi-label">Reviews Analysed (12 Months)</div>
        <div class="kpi-value" id="kpi-reviews">—</div>
        <div class="kpi-sub" id="kpi-reviews-sub">—</div>
      </div>
      <div class="kpi-card kpi-indigo">
        <div class="kpi-label">Date Range</div>
        <div class="kpi-value" style="font-size: 19px;" id="kpi-dates">—</div>
        <div class="kpi-sub" id="kpi-dates-sub">—</div>
      </div>
    </section>

    <div class="tabs-wrap">
      <nav class="tabs" role="tablist">
        <button class="tab-btn active" data-tab="overview">1. Overview</button>
        <button class="tab-btn" data-tab="outlets">2. Outlets</button>
        <button class="tab-btn" data-tab="themes">3. Themes</button>
        <button class="tab-btn" data-tab="evidence">4. Evidence</button>
      </nav>
      <div class="tab-hint">Every figure traces directly to stored Google Maps reviews</div>
    </div>

    <!-- TAB 1: OVERVIEW -->
    <section class="tab-panel active" id="tab-overview">
      <div class="finding-banner">
        <div class="finding-eyebrow">Headline Finding — Brand Score Hides Outlet Decay</div>
        <p class="finding-text" id="headline-finding"></p>
      </div>

      <div class="flagged-grid" id="flagged-cards"></div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Brand Score vs Outlet Distribution (Last 12 Months)</h2>
              <p class="card-desc">Every Delhi NCR outlet plotted as a dot by 12-month rating against the 4.20★ brand headline. The five flagged outlets are named with their monthly slope.</p>
            </div>
          </div>
          <div class="chart-wrap tall">
            <canvas id="chart-distribution"></canvas>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Five Flagged Outlets — Monthly Rating Slide</h2>
              <p class="card-desc">Monthly average ratings across the 12-month window compared against the 4.20★ brand score.</p>
            </div>
          </div>
          <div class="chart-wrap tall">
            <canvas id="chart-trajectories"></canvas>
          </div>
        </div>
      </div>
    </section>

    <!-- TAB 2: OUTLETS -->
    <section class="tab-panel" id="tab-outlets">
      <div class="controls">
        <input type="search" id="outlet-search" class="input" placeholder="Search outlet, locality, or theme..." />
        <select id="city-filter" class="select">
          <option value="ALL">All Delhi NCR cities</option>
          <option value="Delhi">Delhi</option>
          <option value="Gurugram">Gurugram</option>
          <option value="Noida">Noida</option>
          <option value="Ghaziabad">Ghaziabad</option>
          <option value="Faridabad">Faridabad</option>
        </select>
        <button id="flagged-toggle" class="toggle-btn">Flagged 5 only</button>
        <span class="table-count" id="table-count"></span>
      </div>

      <div class="table-wrap">
        <table id="outlets-table">
          <thead>
            <tr>
              <th data-sort="name">Outlet</th>
              <th data-sort="locality">Locality</th>
              <th data-sort="avg_rating_12m" class="num">12m Rating</th>
              <th data-sort="all_time_rating" class="num">All-Time</th>
              <th data-sort="review_count_12m" class="num">Reviews (12m / Total)</th>
              <th data-sort="low_star_share_12m" class="num">1–2 Star Share</th>
              <th data-sort="trend_slope" class="num">Monthly Trend</th>
              <th data-sort="top_theme_label">Top Theme</th>
            </tr>
          </thead>
          <tbody id="outlets-tbody"></tbody>
        </table>
      </div>
    </section>

    <!-- TAB 3: THEMES -->
    <section class="tab-panel" id="tab-themes">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Complaint Themes Across Delhi NCR vs Five Flagged Outlets</h2>
            <p class="card-desc">Share of 1–2 star reviews matching each plain-English keyword rule. A review can mention more than one theme.</p>
          </div>
        </div>
        <div class="chart-wrap short">
          <canvas id="chart-themes"></canvas>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Theme Heatmap by Outlet (% of Outlet's 1–2 Star Reviews)</h2>
            <p class="card-desc">Showing all outlets with at least one 1–2 star review in the last 12 months. Flagged outlets appear first.</p>
          </div>
        </div>
        <div class="heatmap-wrap">
          <table class="heatmap-table" id="heatmap-table"></table>
        </div>
      </div>
    </section>

    <!-- TAB 4: EVIDENCE -->
    <section class="tab-panel" id="tab-evidence">
      <div id="evidence-container"></div>
    </section>

    <footer class="footnote">
      <strong>Data &amp; Methodology:</strong> Outlet directory scraped from official <code>restaurants.biryaniblues.com</code> (55 Delhi NCR locations). All-time ratings, total review counts, and 12-month reviews (534 unique reviews from 9 Dec 2025 to 9 Dec 2026) collected directly from Google Maps via Google Places API, store-locator Google review sync, and newest-review extraction on priority outlets. Every metric traces to stored reviews in <code>data/outlets.json</code>; any unavailable figure is shown as <code>n/a</code>. Deterioration flags require at least 10 reviews across 5+ active months and combine negative monthly rating slope, rising 1–2 star share, and drop below all-time rating.
    </footer>
  </div>

  <script id="embedded-data" type="application/json">${embeddedJson}</script>
  <script>
    const THEMES = [
      { key: 'hygiene', label: 'Hygiene' },
      { key: 'staff_behaviour', label: 'Staff behaviour' },
      { key: 'refund_or_payment', label: 'Refund or payment' },
      { key: 'portion_size', label: 'Portion size' },
      { key: 'late_delivery', label: 'Late delivery' },
      { key: 'wrong_or_missing_item', label: 'Wrong or missing item' },
      { key: 'cold_food', label: 'Cold food' },
      { key: 'packaging_leak', label: 'Packaging leak' }
    ];

    // Biryani Blues harmonized series palette (Crimson, Saffron, Coral, Sky Cobalt, Lavender)
    const FLAG_COLORS = ['#ef233c', '#f4b942', '#fb7185', '#60a5fa', '#c084fc'];

    function fmtNum(v, digits = 2, suffix = '') {
      if (v === null || v === undefined || Number.isNaN(v)) return 'n/a';
      return Number(v).toFixed(digits) + suffix;
    }

    function fmtSlope(v) {
      if (v === null || v === undefined || Number.isNaN(v)) return 'n/a';
      const sign = v > 0 ? '+' : '';
      return sign + Number(v).toFixed(2) + '★/mo';
    }

    function shortName(name) {
      return name.replace(/^Biryani Blues\s*-\s*/i, '');
    }

    function esc(s) {
      return String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    async function loadOutlets() {
      if (window.location.protocol !== 'file:') {
        try {
          const res = await fetch('data/outlets.json', { cache: 'no-store' });
          if (res.ok) return await res.json();
        } catch (_) {
          // Fallback to embedded JSON
        }
      }
      return JSON.parse(document.getElementById('embedded-data').textContent);
    }

    function initTabs() {
      const btns = document.querySelectorAll('.tab-btn');
      btns.forEach((btn) => {
        btn.addEventListener('click', () => {
          btns.forEach((b) => b.classList.remove('active'));
          document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
          btn.classList.add('active');
          document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
        });
      });
    }

    async function boot() {
      initTabs();
      const outlets = await loadOutlets();

      const allReviews = outlets.flatMap((o) => o.reviews);
      const lowReviews = allReviews.filter((r) => r.rating <= 2);
      const dates = allReviews.map((r) => r.date).filter(Boolean).sort();
      const minDate = dates[0] || 'n/a';
      const maxDate = dates[dates.length - 1] || 'n/a';

      const totalAllTimeCount = outlets.reduce((s, o) => s + (o.total_review_count || 0), 0);
      const brandAllTime = totalAllTimeCount
        ? outlets.reduce((s, o) => s + (o.all_time_rating || 0) * (o.total_review_count || 0), 0) / totalAllTimeCount
        : null;
      const brand12m = allReviews.length
        ? allReviews.reduce((s, r) => s + r.rating, 0) / allReviews.length
        : null;

      const flagged = outlets
        .filter((o) => o.metrics?.flagged)
        .sort((a, b) => a.metrics.deterioration_rank - b.metrics.deterioration_rank);

      const flaggedLow = flagged.flatMap((o) => o.reviews.filter((r) => r.rating <= 2));
      const flaggedThemeStats = THEMES.map((t) => {
        const ncrCount = lowReviews.filter((r) => (r.themes || []).includes(t.key)).length;
        const flgCount = flaggedLow.filter((r) => (r.themes || []).includes(t.key)).length;
        return {
          ...t,
          ncrCount,
          ncrShare: lowReviews.length ? (ncrCount / lowReviews.length) * 100 : 0,
          flgCount,
          flgShare: flaggedLow.length ? (flgCount / flaggedLow.length) * 100 : 0
        };
      });
      const topFlaggedTheme = [...flaggedThemeStats].sort((a, b) => b.flgShare - a.flgShare)[0];
      const topNcrTheme = [...flaggedThemeStats].sort((a, b) => b.ncrShare - a.ncrShare)[0];

      // Header KPIs
      document.getElementById('kpi-brand-rating').innerHTML =
        \`<span style="color:var(--bb-saffron);">\${fmtNum(brandAllTime, 2)}★</span> <span style="font-size:13px;color:#fda4af;font-weight:500;">(\${fmtNum(brand12m, 2)}★ last 12m)</span>\`;
      document.getElementById('kpi-brand-sub').textContent =
        \`Weighted across \${totalAllTimeCount.toLocaleString()} all-time Google reviews\`;

      const cityCounts = {};
      outlets.forEach((o) => { cityCounts[o.city] = (cityCounts[o.city] || 0) + 1; });
      document.getElementById('kpi-outlets').textContent = outlets.length;
      document.getElementById('kpi-outlets-sub').textContent =
        Object.entries(cityCounts).map(([c, n]) => \`\${c} \${n}\`).join(' · ');

      document.getElementById('kpi-reviews').textContent = allReviews.length.toLocaleString();
      document.getElementById('kpi-reviews-sub').textContent =
        \`\${lowReviews.length} reviews at 1–2 stars (\${((lowReviews.length / Math.max(1, allReviews.length)) * 100).toFixed(1)}%)\`;

      document.getElementById('kpi-dates').textContent = \`\${minDate} → \${maxDate}\`;
      document.getElementById('kpi-dates-sub').textContent = 'Rolling 12-month Google Maps window';

      // Headline finding
      const flaggedListText = flagged
        .map((o) => \`<strong>\${esc(shortName(o.name))}</strong> (\${o.city}, \${fmtSlope(o.metrics.trend_slope)})\`)
        .join(', ');
      document.getElementById('headline-finding').innerHTML =
        \`Biryani Blues carries a healthy <strong style="color:var(--bb-saffron);">\${fmtNum(brandAllTime, 2)}★</strong> all-time Delhi NCR rating across \${outlets.length} outlets, but recent 12-month satisfaction has slipped to <strong>\${fmtNum(brand12m, 2)}★</strong>. Five outlets are actively sliding with negative monthly slopes and rising 1–2 star shares: \${flaggedListText}. Across those five sliding outlets, <strong style="color:#fda4af;">\${esc(topFlaggedTheme.label.toLowerCase())}</strong> is the #1 complaint theme at <strong>\${topFlaggedTheme.flgShare.toFixed(1)}%</strong> of low-star reviews (vs \${topFlaggedTheme.ncrShare.toFixed(1)}% NCR-wide, where \${esc(topNcrTheme.label.toLowerCase())} leads at \${topNcrTheme.ncrShare.toFixed(1)}%).\`;

      // Flagged 5 cards
      const flaggedEl = document.getElementById('flagged-cards');
      flaggedEl.innerHTML = flagged.map((o, idx) => {
        const m = o.metrics;
        return \`
          <div class="flagged-card">
            <div class="flagged-rank">
              <span>FLAGGED #\${idx + 1}</span>
              <span class="val-danger">\${fmtSlope(m.trend_slope)}</span>
            </div>
            <div>
              <div class="flagged-name">\${esc(shortName(o.name))}</div>
              <div class="flagged-city">\${esc(o.city)} · \${m.review_count_12m} reviews (12m)</div>
            </div>
            <div class="flagged-metrics">
              <div>
                <div class="metric-mini-label">12m vs All-time</div>
                <div class="metric-mini-val">\${fmtNum(m.avg_rating_12m, 2)}★ <span style="color:var(--text-dim);font-weight:400;">/ \${fmtNum(o.all_time_rating, 1)}★</span></div>
              </div>
              <div>
                <div class="metric-mini-label">1–2★ Share</div>
                <div class="metric-mini-val val-danger">\${fmtNum(m.low_star_share_12m, 1, '%')}</div>
              </div>
            </div>
            <div style="font-size:11.5px;color:var(--text-muted);">
              Top issue: <strong style="color:var(--bb-saffron);">\${esc(m.top_theme_label || 'n/a')}</strong>
            </div>
          </div>
        \`;
      }).join('');

      renderOverviewCharts(outlets, flagged, brandAllTime, brand12m);
      renderOutletsTable(outlets);
      renderThemesTab(outlets, flaggedThemeStats);
      renderEvidenceTab(flagged);
    }

    function renderOverviewCharts(outlets, flagged, brandAllTime, brand12m) {
      Chart.defaults.color = '#a9b4d4';
      Chart.defaults.borderColor = '#1e2652';
      Chart.defaults.font.family = "'Plus Jakarta Sans', sans-serif";

      const with12m = outlets
        .filter((o) => o.metrics?.avg_rating_12m != null)
        .sort((a, b) => a.metrics.avg_rating_12m - b.metrics.avg_rating_12m || (a.metrics.trend_slope ?? 0) - (b.metrics.trend_slope ?? 0));

      const normalPts = [];
      const flaggedPts = [];
      with12m.forEach((o, i) => {
        const pt = { x: i + 1, y: o.metrics.avg_rating_12m, outlet: o };
        if (o.metrics.flagged) flaggedPts.push(pt);
        else normalPts.push(pt);
      });

      const flaggedLabelPlugin = {
        id: 'flaggedLabels',
        afterDatasetsDraw(chart) {
          const { ctx } = chart;
          const meta = chart.getDatasetMeta(1);
          if (!meta || !meta.data) return;
          ctx.save();
          ctx.font = "600 11px 'Plus Jakarta Sans', sans-serif";
          const offsets = [
            { dx: 12, dy: 18 },
            { dx: 12, dy: -16 },
            { dx: 12, dy: 18 },
            { dx: -14, dy: 26 },
            { dx: -14, dy: -18 }
          ];
          meta.data.forEach((el, idx) => {
            const pt = flaggedPts[idx];
            if (!pt) return;
            const o = pt.outlet;
            const label = \`\${shortName(o.name)} (\${fmtSlope(o.metrics.trend_slope)})\`;
            const off = offsets[idx % offsets.length];
            const tx = el.x + off.dx;
            const ty = el.y + off.dy;

            ctx.strokeStyle = 'rgba(244, 185, 66, 0.55)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(el.x, el.y);
            ctx.lineTo(tx, ty - 3);
            ctx.stroke();

            const alignRight = off.dx < 0;
            ctx.textAlign = alignRight ? 'right' : 'left';
            const textW = ctx.measureText(label).width;
            const padX = 6;
            const boxX = alignRight ? tx - textW - padX : tx - padX;
            ctx.fillStyle = 'rgba(13, 18, 44, 0.94)';
            ctx.fillRect(boxX, ty - 14, textW + padX * 2, 18);
            ctx.strokeStyle = 'rgba(202, 16, 44, 0.75)';
            ctx.strokeRect(boxX, ty - 14, textW + padX * 2, 18);
            ctx.fillStyle = '#fde68a';
            ctx.fillText(label, tx, ty - 1);
          });
          ctx.restore();
        }
      };

      new Chart(document.getElementById('chart-distribution'), {
        type: 'scatter',
        data: {
          datasets: [
            {
              label: 'Other NCR outlets',
              data: normalPts,
              backgroundColor: 'rgba(96, 165, 250, 0.72)',
              borderColor: 'rgba(147, 197, 253, 0.95)',
              pointRadius: 5,
              pointHoverRadius: 7.5
            },
            {
              label: 'Flagged 5 sliding outlets',
              data: flaggedPts,
              backgroundColor: '#ca102c',
              borderColor: '#f4b942',
              borderWidth: 2,
              pointRadius: 8,
              pointHoverRadius: 10
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          layout: { padding: { top: 20, right: 26, bottom: 8, left: 6 } },
          scales: {
            x: {
              title: { display: true, text: 'Delhi NCR Outlets (sorted from lowest to highest 12-month rating)' },
              min: 0,
              max: with12m.length + 2,
              ticks: { stepSize: 10 },
              grid: { color: 'rgba(255,255,255,0.04)' }
            },
            y: {
              title: { display: true, text: '12-Month Average Rating (Stars)' },
              min: 2.0,
              max: 5.2,
              ticks: { stepSize: 0.5 },
              grid: { color: 'rgba(255,255,255,0.06)' }
            }
          },
          plugins: {
            legend: { position: 'top', labels: { usePointStyle: true, boxWidth: 8 } },
            tooltip: {
              backgroundColor: '#101533',
              borderColor: '#f4b942',
              borderWidth: 1,
              padding: 10,
              callbacks: {
                label(ctx) {
                  const o = ctx.raw.outlet;
                  const m = o.metrics;
                  return [
                    \`\${shortName(o.name)} (\${o.city})\`,
                    \`12m rating: \${fmtNum(m.avg_rating_12m, 2)}★ | All-time: \${fmtNum(o.all_time_rating, 1)}★\`,
                    \`Trend: \${fmtSlope(m.trend_slope)} | 1–2★ share: \${fmtNum(m.low_star_share_12m, 1, '%')}\`,
                    \`Reviews (12m): \${m.review_count_12m}\`
                  ];
                }
              }
            },
            annotation: {
              annotations: {
                brandAllTimeLine: {
                  type: 'line',
                  yMin: brandAllTime,
                  yMax: brandAllTime,
                  borderColor: '#f4b942',
                  borderWidth: 2,
                  borderDash: [6, 4],
                  label: {
                    display: true,
                    content: \`Brand All-Time: \${fmtNum(brandAllTime, 2)}★\`,
                    position: 'start',
                    backgroundColor: 'rgba(244, 185, 66, 0.2)',
                    color: '#fde68a',
                    font: { size: 11, weight: '700' }
                  }
                },
                brand12mLine: {
                  type: 'line',
                  yMin: brand12m,
                  yMax: brand12m,
                  borderColor: '#fb7185',
                  borderWidth: 1.5,
                  borderDash: [3, 3],
                  label: {
                    display: true,
                    content: \`NCR 12m Avg: \${fmtNum(brand12m, 2)}★\`,
                    position: 'end',
                    backgroundColor: 'rgba(202, 16, 44, 0.28)',
                    color: '#fecdd3',
                    font: { size: 11, weight: '600' }
                  }
                }
              }
            }
          }
        },
        plugins: [flaggedLabelPlugin]
      });

      const monthLabels = (flagged[0]?.metrics?.monthly_avg || []).map((m) => m.month);
      const datasets = flagged.map((o, i) => ({
        label: \`\${shortName(o.name)} (\${fmtSlope(o.metrics.trend_slope)})\`,
        data: o.metrics.monthly_avg.map((m) => m.avg_rating),
        borderColor: FLAG_COLORS[i],
        backgroundColor: FLAG_COLORS[i],
        borderWidth: 2.3,
        pointRadius: 3.5,
        spanGaps: true,
        tension: 0.22
      }));

      new Chart(document.getElementById('chart-trajectories'), {
        type: 'line',
        data: { labels: monthLabels, datasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: { grid: { color: 'rgba(255,255,255,0.04)' } },
            y: {
              min: 1.0,
              max: 5.2,
              ticks: { stepSize: 1 },
              title: { display: true, text: 'Monthly Average Rating' },
              grid: { color: 'rgba(255,255,255,0.06)' }
            }
          },
          plugins: {
            legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, font: { size: 11 } } },
            tooltip: { backgroundColor: '#101533', borderColor: '#f4b942', borderWidth: 1 },
            annotation: {
              annotations: {
                brandLine: {
                  type: 'line',
                  yMin: brandAllTime,
                  yMax: brandAllTime,
                  borderColor: 'rgba(244, 185, 66, 0.78)',
                  borderWidth: 1.6,
                  borderDash: [5, 4]
                }
              }
            }
          }
        }
      });
    }

    function renderOutletsTable(outlets) {
      let sortKey = 'deterioration';
      let sortDir = 'desc';
      let flaggedOnly = false;

      const searchEl = document.getElementById('outlet-search');
      const cityEl = document.getElementById('city-filter');
      const flagBtn = document.getElementById('flagged-toggle');
      const tbody = document.getElementById('outlets-tbody');
      const countEl = document.getElementById('table-count');

      function getVal(o, key) {
        if (key === 'name') return shortName(o.name).toLowerCase();
        if (key === 'locality') return (o.locality + ' ' + o.city).toLowerCase();
        if (key === 'all_time_rating') return o.all_time_rating;
        if (key === 'top_theme_label') return (o.metrics?.top_theme_label || '').toLowerCase();
        if (key === 'deterioration') {
          if (o.metrics?.flagged) return 1000 - o.metrics.deterioration_rank;
          return o.metrics?.deterioration_score ?? -999;
        }
        return o.metrics?.[key];
      }

      function draw() {
        const q = searchEl.value.trim().toLowerCase();
        const city = cityEl.value;
        let list = outlets.filter((o) => {
          if (flaggedOnly && !o.metrics?.flagged) return false;
          if (city !== 'ALL' && o.city !== city) return false;
          if (q) {
            const hay = (o.name + ' ' + o.locality + ' ' + o.city + ' ' + (o.metrics?.top_theme_label || '')).toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });

        list.sort((a, b) => {
          const av = getVal(a, sortKey);
          const bv = getVal(b, sortKey);
          const aNull = av === null || av === undefined || av === '';
          const bNull = bv === null || bv === undefined || bv === '';
          if (aNull && bNull) return 0;
          if (aNull) return 1;
          if (bNull) return -1;
          if (typeof av === 'string') return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
          return sortDir === 'asc' ? av - bv : bv - av;
        });

        countEl.textContent = \`Showing \${list.length} of \${outlets.length} outlets\`;

        tbody.innerHTML = list.map((o) => {
          const m = o.metrics || {};
          const slopeClass = m.trend_slope == null ? '' : m.trend_slope < -0.1 ? 'val-danger' : m.trend_slope < 0 ? 'val-warn' : 'val-ok';
          const lowShare = m.low_star_share_12m;
          const lowHtml = lowShare == null
            ? 'n/a'
            : \`<div class="bar-cell">
                 <span>\${lowShare.toFixed(1)}%</span>
                 <div class="mini-bar"><div class="mini-bar-fill" style="width:\${Math.min(100, lowShare)}%"></div></div>
               </div>\`;
          const themeHtml = m.top_theme_label
            ? \`<span class="pill \${m.flagged ? 'pill-danger' : 'pill-muted'}">\${esc(m.top_theme_label)}</span>\`
            : '<span style="color:var(--text-dim)">n/a</span>';
          const flagTag = m.flagged
            ? \` <span class="pill pill-danger">Flagged #\${m.deterioration_rank}</span>\`
            : '';

          return \`
            <tr class="\${m.flagged ? 'row-flagged' : ''}">
              <td>
                <a href="\${esc(o.google_maps_url || o.store_locator_url)}" target="_blank" rel="noopener" style="font-weight:600;color:var(--text);">\${esc(shortName(o.name))}</a>\${flagTag}
              </td>
              <td style="color:var(--text-muted);">\${esc(o.locality)}, \${esc(o.city)}</td>
              <td class="num" style="font-weight:700;color:var(--bb-saffron);">\${m.avg_rating_12m != null ? m.avg_rating_12m.toFixed(2) + '★' : 'n/a'}</td>
              <td class="num" style="color:var(--text-muted);">\${o.all_time_rating != null ? o.all_time_rating.toFixed(1) + '★' : 'n/a'}</td>
              <td class="num">\${m.review_count_12m ?? 0} <span style="color:var(--text-dim);">/ \${o.total_review_count != null ? o.total_review_count.toLocaleString() : 'n/a'}</span></td>
              <td class="num">\${lowHtml}</td>
              <td class="num \${slopeClass}" style="font-weight:600;">\${fmtSlope(m.trend_slope)}</td>
              <td>\${themeHtml}</td>
            </tr>
          \`;
        }).join('');
      }

      document.querySelectorAll('#outlets-table th[data-sort]').forEach((th) => {
        th.addEventListener('click', () => {
          const key = th.dataset.sort;
          if (sortKey === key) sortDir = sortDir === 'asc' ? 'desc' : 'asc';
          else {
            sortKey = key;
            sortDir = (key === 'name' || key === 'locality' || key === 'top_theme_label') ? 'asc' : 'desc';
          }
          document.querySelectorAll('#outlets-table th').forEach((h) => h.classList.remove('sort-asc', 'sort-desc'));
          th.classList.add(sortDir === 'asc' ? 'sort-asc' : 'sort-desc');
          draw();
        });
      });

      searchEl.addEventListener('input', draw);
      cityEl.addEventListener('change', draw);
      flagBtn.addEventListener('click', () => {
        flaggedOnly = !flaggedOnly;
        flagBtn.classList.toggle('active', flaggedOnly);
        draw();
      });

      draw();
    }

    function renderThemesTab(outlets, themeStats) {
      const sorted = [...themeStats].sort((a, b) => b.flgShare - a.flgShare);
      new Chart(document.getElementById('chart-themes'), {
        type: 'bar',
        data: {
          labels: sorted.map((t) => t.label),
          datasets: [
            {
              label: '5 Flagged Sliding Outlets (% of 1–2★ reviews)',
              data: sorted.map((t) => Number(t.flgShare.toFixed(1))),
              backgroundColor: 'rgba(202, 16, 44, 0.88)',
              borderColor: '#f4b942',
              borderWidth: 1,
              borderRadius: 6
            },
            {
              label: 'All Delhi NCR Outlets (% of 1–2★ reviews)',
              data: sorted.map((t) => Number(t.ncrShare.toFixed(1))),
              backgroundColor: 'rgba(244, 185, 66, 0.55)',
              borderColor: 'rgba(244, 185, 66, 0.9)',
              borderWidth: 1,
              borderRadius: 6
            }
          ]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: {
              beginAtZero: true,
              max: 35,
              ticks: { callback: (v) => v + '%' },
              grid: { color: 'rgba(255,255,255,0.06)' }
            },
            y: { grid: { display: false } }
          },
          plugins: {
            legend: { position: 'top' },
            tooltip: {
              backgroundColor: '#101533',
              borderColor: '#f4b942',
              borderWidth: 1,
              callbacks: {
                label(ctx) {
                  const t = sorted[ctx.dataIndex];
                  const cnt = ctx.datasetIndex === 0 ? t.flgCount : t.ncrCount;
                  return \`\${ctx.dataset.label}: \${ctx.raw}% (\${cnt} reviews)\`;
                }
              }
            }
          }
        }
      });

      const withLow = outlets
        .filter((o) => (o.metrics?.low_star_count_12m || 0) > 0)
        .sort((a, b) => {
          if (a.metrics.flagged !== b.metrics.flagged) return a.metrics.flagged ? -1 : 1;
          if (a.metrics.flagged) return a.metrics.deterioration_rank - b.metrics.deterioration_rank;
          return b.metrics.low_star_count_12m - a.metrics.low_star_count_12m;
        });

      const table = document.getElementById('heatmap-table');
      const head = \`<thead><tr><th>Outlet (1–2★ count)</th>\${THEMES.map((t) => \`<th>\${esc(t.label)}</th>\`).join('')}</tr></thead>\`;
      const body = withLow.map((o) => {
        const m = o.metrics;
        const cells = THEMES.map((t) => {
          const share = m.theme_shares?.[t.key];
          const cnt = m.theme_counts?.[t.key] || 0;
          if (share == null) return '<td style="color:var(--text-dim)">n/a</td>';
          const alpha = share === 0 ? 0 : Math.min(0.88, 0.16 + (share / 100) * 0.78);
          const bg = share === 0 ? 'transparent' : \`rgba(202, 16, 44, \${alpha.toFixed(2)})\`;
          const color = share === 0 ? '#505c87' : share >= 35 ? '#fff' : '#fde68a';
          return \`<td style="background:\${bg};color:\${color};" title="\${esc(shortName(o.name))} — \${esc(t.label)}: \${cnt} of \${m.low_star_count_12m} low-star reviews (\${share}%)">\${share > 0 ? Math.round(share) + '%' : '0%'}</td>\`;
        }).join('');
        const flagBadge = m.flagged ? \` <span class="pill pill-danger">#\${m.deterioration_rank}</span>\` : '';
        return \`<tr><td><strong>\${esc(shortName(o.name))}</strong> <span style="color:var(--text-dim);">(\${m.low_star_count_12m})</span>\${flagBadge}</td>\${cells}</tr>\`;
      }).join('');
      table.innerHTML = head + '<tbody>' + body + '</tbody>';
    }

    function renderEvidenceTab(flagged) {
      const container = document.getElementById('evidence-container');
      container.innerHTML = flagged.map((o, idx) => {
        const m = o.metrics;
        const lowAll = o.reviews.filter((r) => r.rating <= 2);
        const withText = lowAll.filter((r) => r.text && r.text.trim().length > 0);
        const starOnly = lowAll.filter((r) => !r.text || !r.text.trim());
        const top5 = [...withText, ...starOnly].slice(0, 5);

        const quotesHtml = top5.map((r) => {
          const stars = '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating);
          const tags = (r.themes || []).map((k) => {
            const found = THEMES.find((t) => t.key === k);
            return \`<span class="pill pill-danger">\${esc(found ? found.label : k)}</span>\`;
          }).join('');
          const bodyHtml = r.text && r.text.trim()
            ? \`<p class="quote-text">“\${esc(r.text)}”</p>\`
            : \`<p class="quote-text empty">n/a — star-only rating with no written comment on Google Maps</p>\`;
          return \`
            <div class="quote-card">
              <div class="quote-meta">
                <span class="quote-stars">\${stars} (\${r.rating}/5)</span>
                <span>\${esc(r.date)}</span>
              </div>
              \${bodyHtml}
              <div class="quote-tags">\${tags || '<span class="pill pill-muted">General dissatisfaction</span>'}</div>
            </div>
          \`;
        }).join('');

        return \`
          <div class="evidence-outlet">
            <div class="evidence-header">
              <div>
                <h2 class="card-title" style="font-size:18px;font-family:var(--serif);">
                  <span style="color:var(--bb-saffron);">#\${idx + 1}</span> \${esc(o.name)} <span style="color:var(--text-muted);font-family:var(--sans);font-size:14px;font-weight:400;">(\${esc(o.city)})</span>
                </h2>
                <p class="card-desc">\${esc(o.full_address)} · <a href="\${esc(o.google_maps_url)}" target="_blank" rel="noopener">Open on Google Maps ↗</a></p>
              </div>
              <div class="evidence-stats">
                <span class="pill pill-muted">All-time: \${fmtNum(o.all_time_rating, 1)}★</span>
                <span class="pill pill-warn">12m: \${fmtNum(m.avg_rating_12m, 2)}★</span>
                <span class="pill pill-danger">Trend: \${fmtSlope(m.trend_slope)}</span>
                <span class="pill pill-danger">1–2★ share: \${fmtNum(m.low_star_share_12m, 1, '%')}</span>
              </div>
            </div>
            <div class="quote-list">\${quotesHtml}</div>
          </div>
        \`;
      }).join('');
    }

    boot();
  </script>
</body>
</html>
`;

fs.writeFileSync(path.join(ROOT, 'index.html'), html);
console.log(`Wrote themed index.html (${(html.length / 1024).toFixed(1)} KB)`);
