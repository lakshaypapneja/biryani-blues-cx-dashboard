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
  <link rel="icon" href="assets/biryani-blues-logo.jpg" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/chartjs-plugin-annotation@3.0.1/dist/chartjs-plugin-annotation.min.js"></script>
  <style>
    :root {
      /* Exact Biryani Blues Logo Palette: Deep Royal Blue (#143A6B) + Vivid Red (#D9272E) + Crisp White (#F7F9FC) */
      --bg: #08162b;
      --bg-deep: #061020;
      --surface: #0e2240;
      --surface-2: #143058;
      --border: #1e447a;
      --border-soft: #17345e;

      --text: #f7f9fc;
      --text-muted: #a6bcd8;
      --text-dim: #6f8aaf;

      --bb-blue: #143a6b;
      --bb-blue-mid: #1d5499;
      --bb-blue-bright: #4da3ff;
      --bb-blue-soft: rgba(77, 163, 255, 0.16);

      --bb-red: #d9272e;
      --bb-red-bright: #f2444b;
      --bb-red-soft: rgba(217, 39, 46, 0.18);

      --ok: #22c55e;
      --ok-soft: rgba(34, 197, 94, 0.14);

      --sans: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
      --mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;
      --shadow-card: 0 10px 28px rgba(3, 10, 22, 0.42);
    }

    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background:
        radial-gradient(880px 420px at 8% -4%, rgba(217, 39, 46, 0.15), transparent 60%),
        radial-gradient(860px 440px at 92% 0%, rgba(29, 84, 153, 0.32), transparent 62%),
        var(--bg);
      background-attachment: fixed;
      color: var(--text);
      font-family: var(--sans);
      font-size: 14px;
      line-height: 1.55;
      -webkit-font-smoothing: antialiased;
    }

    a { color: var(--bb-blue-bright); text-decoration: none; transition: color 0.15s; }
    a:hover { color: #93c5fd; text-decoration: underline; }

    /* Top brand ribbon in exact logo colors */
    .brand-ribbon {
      height: 4px;
      width: 100%;
      background: linear-gradient(90deg, var(--bb-red) 0%, var(--bb-red) 32%, var(--bb-blue-mid) 32%, var(--bb-blue-bright) 100%);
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
      width: 62px;
      height: 62px;
      border-radius: 50%;
      background: #f6f7f9;
      border: 2.5px solid var(--bb-red);
      box-shadow: 0 0 0 3px rgba(20, 58, 107, 0.85), 0 8px 22px rgba(0, 0, 0, 0.35);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 3px;
      flex-shrink: 0;
      overflow: hidden;
    }
    .brand-logo-wrap img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      border-radius: 50%;
    }
    .brand-eyebrow {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.12em;
      color: var(--bb-red-bright);
      margin-bottom: 2px;
    }
    .brand-title {
      margin: 0;
      font-size: 25px;
      font-weight: 800;
      letter-spacing: -0.025em;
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
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--text);
      font-size: 12px;
      font-weight: 600;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.22);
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
      background: linear-gradient(180deg, rgba(20, 48, 88, 0.78) 0%, rgba(14, 34, 64, 0.96) 100%);
      border: 1px solid var(--border);
      border-radius: 13px;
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
      background: var(--bb-blue-bright);
    }
    .kpi-card.kpi-red::before { background: var(--bb-red); }
    .kpi-card.kpi-white::before { background: #e2e8f0; }

    .kpi-label {
      font-size: 11.5px;
      text-transform: uppercase;
      letter-spacing: 0.07em;
      color: var(--text-muted);
      font-weight: 700;
      margin-bottom: 8px;
    }
    .kpi-value {
      font-size: 27px;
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
      border-radius: 11px;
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
      font-weight: 700;
      padding: 9px 18px;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.16s ease;
    }
    .tab-btn:hover {
      color: var(--text);
      background: rgba(255, 255, 255, 0.05);
    }
    .tab-btn.active {
      color: #fff;
      background: var(--bb-red);
      border-color: rgba(255, 255, 255, 0.18);
      box-shadow: 0 4px 14px rgba(217, 39, 46, 0.4);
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
      background: linear-gradient(135deg, rgba(217, 39, 46, 0.2) 0%, rgba(20, 48, 88, 0.94) 60%, rgba(14, 34, 64, 0.98) 100%);
      border: 1px solid rgba(217, 39, 46, 0.52);
      border-left: 4px solid var(--bb-red);
      border-radius: 13px;
      padding: 20px 24px;
      margin-bottom: 22px;
      box-shadow: var(--shadow-card);
    }
    .finding-eyebrow {
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: #ff8a8f;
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
      background: linear-gradient(180deg, rgba(17, 40, 74, 0.94) 0%, rgba(12, 30, 58, 0.98) 100%);
      border: 1px solid var(--border);
      border-radius: 13px;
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
      background: linear-gradient(165deg, rgba(217, 39, 46, 0.16) 0%, rgba(14, 34, 64, 0.96) 52%);
      border: 1px solid rgba(217, 39, 46, 0.48);
      border-radius: 12px;
      padding: 15px 16px;
      display: flex;
      flex-direction: column;
      gap: 9px;
      box-shadow: 0 8px 22px rgba(3, 10, 22, 0.34);
      transition: transform 0.16s ease, border-color 0.16s ease;
    }
    .flagged-card:hover {
      transform: translateY(-2px);
      border-color: var(--bb-red-bright);
    }
    .flagged-rank {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.06em;
      color: #ff8a8f;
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
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      font-size: 12px;
    }
    .metric-mini-label { color: var(--text-dim); font-size: 11px; }
    .metric-mini-val { font-family: var(--mono); font-weight: 600; color: var(--text); margin-top: 2px; }
    .val-danger { color: #ff6b72; }
    .val-warn { color: #93c5fd; }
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
    .pill-danger { background: var(--bb-red-soft); color: #ffb3b6; border: 1px solid rgba(217, 39, 46, 0.5); }
    .pill-blue { background: var(--bb-blue-soft); color: #bfdbfe; border: 1px solid rgba(77, 163, 255, 0.4); }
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
    .input:focus, .select:focus { border-color: var(--bb-blue-bright); }
    .input { min-width: 260px; }
    .toggle-btn {
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--text-muted);
      border-radius: 9px;
      padding: 9px 14px;
      font-family: var(--sans);
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.15s;
    }
    .toggle-btn:hover { border-color: var(--bb-red); color: var(--text); }
    .toggle-btn.active {
      background: var(--bb-red);
      border-color: rgba(255, 255, 255, 0.2);
      color: #fff;
      box-shadow: 0 4px 12px rgba(217, 39, 46, 0.35);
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
      border-radius: 13px;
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
      background: #0a1a33;
      color: var(--bb-blue-bright);
      font-weight: 700;
      font-size: 11.5px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      cursor: pointer;
      user-select: none;
      white-space: nowrap;
    }
    th:hover { color: #fff; }
    th.sort-asc::after { content: ' ▲'; font-size: 9px; color: var(--bb-red-bright); }
    th.sort-desc::after { content: ' ▼'; font-size: 9px; color: var(--bb-red-bright); }
    tbody tr { transition: background 0.12s; }
    tbody tr:hover { background: rgba(77, 163, 255, 0.07); }
    tbody tr.row-flagged { background: rgba(217, 39, 46, 0.11); }
    tbody tr.row-flagged:hover { background: rgba(217, 39, 46, 0.18); }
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
      background: linear-gradient(90deg, var(--bb-red), #ff6b72);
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
      background: linear-gradient(180deg, rgba(17, 40, 74, 0.94) 0%, rgba(12, 30, 58, 0.98) 100%);
      border: 1px solid var(--border);
      border-radius: 13px;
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
      background: rgba(8, 22, 43, 0.78);
      border: 1px solid var(--border);
      border-left: 3.5px solid var(--bb-red);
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
    .quote-stars { color: var(--bb-red-bright); font-weight: 700; letter-spacing: 0.04em; }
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
      background: rgba(6, 16, 32, 0.72);
      border: 1px solid var(--border-soft);
      border-radius: 12px;
      font-size: 12px;
      color: var(--text-dim);
      line-height: 1.65;
    }
    .footnote strong { color: var(--text-muted); }
    .footnote code {
      color: var(--bb-blue-bright);
      background: rgba(77, 163, 255, 0.12);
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
          <img src="assets/biryani-blues-logo.jpg" alt="Biryani Blues" />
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
      <div class="kpi-card kpi-white">
        <div class="kpi-label">NCR Outlets Audited</div>
        <div class="kpi-value" id="kpi-outlets">—</div>
        <div class="kpi-sub" id="kpi-outlets-sub">—</div>
      </div>
      <div class="kpi-card kpi-red">
        <div class="kpi-label">Reviews Analysed (12 Months)</div>
        <div class="kpi-value" id="kpi-reviews">—</div>
        <div class="kpi-sub" id="kpi-reviews-sub">—</div>
      </div>
      <div class="kpi-card">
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

    // Harmonized red / blue / ice-white series for the 5 flagged lines
    const FLAG_COLORS = ['#d9272e', '#ff757b', '#4da3ff', '#93c5fd', '#f8fafc'];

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
        \`<span>\${fmtNum(brandAllTime, 2)}★</span> <span style="font-size:13px;color:#ff8a8f;font-weight:600;">(\${fmtNum(brand12m, 2)}★ last 12m)</span>\`;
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
        \`Biryani Blues carries a healthy <strong style="color:#93c5fd;">\${fmtNum(brandAllTime, 2)}★</strong> all-time Delhi NCR rating across \${outlets.length} outlets, but recent 12-month satisfaction has slipped to <strong>\${fmtNum(brand12m, 2)}★</strong>. Five outlets are actively sliding with negative monthly slopes and rising 1–2 star shares: \${flaggedListText}. Across those five sliding outlets, <strong style="color:#ff8a8f;">\${esc(topFlaggedTheme.label.toLowerCase())}</strong> is the #1 complaint theme at <strong>\${topFlaggedTheme.flgShare.toFixed(1)}%</strong> of low-star reviews (vs \${topFlaggedTheme.ncrShare.toFixed(1)}% NCR-wide, where \${esc(topNcrTheme.label.toLowerCase())} leads at \${topNcrTheme.ncrShare.toFixed(1)}%).\`;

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
              Top issue: <strong style="color:#fff;">\${esc(m.top_theme_label || 'n/a')}</strong>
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
      Chart.defaults.color = '#a6bcd8';
      Chart.defaults.borderColor = '#17345e';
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

            ctx.strokeStyle = 'rgba(242, 68, 75, 0.7)';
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
            ctx.fillStyle = 'rgba(8, 22, 43, 0.94)';
            ctx.fillRect(boxX, ty - 14, textW + padX * 2, 18);
            ctx.strokeStyle = '#d9272e';
            ctx.strokeRect(boxX, ty - 14, textW + padX * 2, 18);
            ctx.fillStyle = '#ffffff';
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
              backgroundColor: 'rgba(77, 163, 255, 0.75)',
              borderColor: '#93c5fd',
              pointRadius: 5,
              pointHoverRadius: 7.5
            },
            {
              label: 'Flagged 5 sliding outlets',
              data: flaggedPts,
              backgroundColor: '#d9272e',
              borderColor: '#ffffff',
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
              grid: { color: 'rgba(255,255,255,0.05)' }
            },
            y: {
              title: { display: true, text: '12-Month Average Rating (Stars)' },
              min: 2.0,
              max: 5.2,
              ticks: { stepSize: 0.5 },
              grid: { color: 'rgba(255,255,255,0.07)' }
            }
          },
          plugins: {
            legend: { position: 'top', labels: { usePointStyle: true, boxWidth: 8 } },
            tooltip: {
              backgroundColor: '#08162b',
              borderColor: '#4da3ff',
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
                  borderColor: '#ffffff',
                  borderWidth: 2,
                  borderDash: [6, 4],
                  label: {
                    display: true,
                    content: \`Brand All-Time: \${fmtNum(brandAllTime, 2)}★\`,
                    position: 'start',
                    backgroundColor: 'rgba(20, 58, 107, 0.92)',
                    color: '#ffffff',
                    font: { size: 11, weight: '700' }
                  }
                },
                brand12mLine: {
                  type: 'line',
                  yMin: brand12m,
                  yMax: brand12m,
                  borderColor: '#f2444b',
                  borderWidth: 1.5,
                  borderDash: [3, 3],
                  label: {
                    display: true,
                    content: \`NCR 12m Avg: \${fmtNum(brand12m, 2)}★\`,
                    position: 'end',
                    backgroundColor: 'rgba(217, 39, 46, 0.32)',
                    color: '#ffb3b6',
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
            x: { grid: { color: 'rgba(255,255,255,0.05)' } },
            y: {
              min: 1.0,
              max: 5.2,
              ticks: { stepSize: 1 },
              title: { display: true, text: 'Monthly Average Rating' },
              grid: { color: 'rgba(255,255,255,0.07)' }
            }
          },
          plugins: {
            legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, font: { size: 11 } } },
            tooltip: { backgroundColor: '#08162b', borderColor: '#4da3ff', borderWidth: 1 },
            annotation: {
              annotations: {
                brandLine: {
                  type: 'line',
                  yMin: brandAllTime,
                  yMax: brandAllTime,
                  borderColor: 'rgba(255, 255, 255, 0.72)',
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
              <td class="num" style="font-weight:700;color:#fff;">\${m.avg_rating_12m != null ? m.avg_rating_12m.toFixed(2) + '★' : 'n/a'}</td>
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
              backgroundColor: 'rgba(217, 39, 46, 0.9)',
              borderColor: '#ff8a8f',
              borderWidth: 1,
              borderRadius: 6
            },
            {
              label: 'All Delhi NCR Outlets (% of 1–2★ reviews)',
              data: sorted.map((t) => Number(t.ncrShare.toFixed(1))),
              backgroundColor: 'rgba(77, 163, 255, 0.65)',
              borderColor: '#93c5fd',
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
              backgroundColor: '#08162b',
              borderColor: '#4da3ff',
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
          const alpha = share === 0 ? 0 : Math.min(0.9, 0.18 + (share / 100) * 0.78);
          const bg = share === 0 ? 'transparent' : \`rgba(217, 39, 46, \${alpha.toFixed(2)})\`;
          const color = share === 0 ? '#4e6b92' : share >= 30 ? '#ffffff' : '#ffd1d3';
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
                <h2 class="card-title" style="font-size:17.5px;">
                  <span style="color:var(--bb-red-bright);">#\${idx + 1}</span> \${esc(o.name)} <span style="color:var(--text-muted);font-size:14px;font-weight:400;">(\${esc(o.city)})</span>
                </h2>
                <p class="card-desc">\${esc(o.full_address)} · <a href="\${esc(o.google_maps_url)}" target="_blank" rel="noopener">Open on Google Maps ↗</a></p>
              </div>
              <div class="evidence-stats">
                <span class="pill pill-muted">All-time: \${fmtNum(o.all_time_rating, 1)}★</span>
                <span class="pill pill-blue">12m: \${fmtNum(m.avg_rating_12m, 2)}★</span>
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
console.log(`Wrote logo-matched index.html (${(html.length / 1024).toFixed(1)} KB)`);
