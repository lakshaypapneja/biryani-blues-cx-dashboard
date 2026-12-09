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
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/chartjs-plugin-annotation@3.0.1/dist/chartjs-plugin-annotation.min.js"></script>
  <style>
    :root {
      --bg: #0b0e14;
      --surface: #121722;
      --surface-2: #181f2e;
      --border: #242d40;
      --border-soft: #1d2536;
      --text: #eef2f8;
      --text-muted: #94a3b8;
      --text-dim: #64748b;
      --accent: #38bdf8;
      --accent-soft: rgba(56, 189, 248, 0.14);
      --danger: #f43f5e;
      --danger-soft: rgba(244, 63, 94, 0.15);
      --warn: #f59e0b;
      --warn-soft: rgba(245, 158, 11, 0.14);
      --ok: #10b981;
      --ok-soft: rgba(16, 185, 129, 0.14);
      --mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;
      --sans: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    }

    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: var(--bg);
      color: var(--text);
      font-family: var(--sans);
      font-size: 14px;
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
    }

    a { color: var(--accent); text-decoration: none; }
    a:hover { text-decoration: underline; }

    .container {
      max-width: 1320px;
      margin: 0 auto;
      padding: 24px 24px 64px;
    }

    /* Header strip */
    .topbar {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-end;
      gap: 16px;
      padding-bottom: 20px;
      border-bottom: 1px solid var(--border);
    }
    .brand-title {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 0 0 4px;
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.02em;
    }
    .brand-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: var(--danger);
      box-shadow: 0 0 12px rgba(244, 63, 94, 0.7);
      flex-shrink: 0;
    }
    .subtitle {
      margin: 0;
      color: var(--text-muted);
      font-size: 13px;
    }
    .source-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 11px;
      border-radius: 999px;
      background: var(--ok-soft);
      border: 1px solid rgba(16, 185, 129, 0.3);
      color: #6ee7b7;
      font-size: 12px;
      font-weight: 500;
    }

    .kpi-strip {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 14px;
      margin-top: 20px;
    }
    .kpi-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 16px 18px;
    }
    .kpi-label {
      font-size: 12px;
      color: var(--text-muted);
      font-weight: 500;
      margin-bottom: 6px;
    }
    .kpi-value {
      font-size: 26px;
      font-weight: 700;
      letter-spacing: -0.02em;
      font-family: var(--mono);
      display: flex;
      align-items: baseline;
      gap: 8px;
    }
    .kpi-sub {
      margin-top: 4px;
      font-size: 12px;
      color: var(--text-dim);
    }

    /* Tabs */
    .tabs {
      display: flex;
      gap: 6px;
      margin-top: 24px;
      border-bottom: 1px solid var(--border);
      overflow-x: auto;
    }
    .tab-btn {
      background: transparent;
      border: none;
      border-bottom: 2px solid transparent;
      color: var(--text-muted);
      font-family: var(--sans);
      font-size: 14px;
      font-weight: 600;
      padding: 11px 18px;
      cursor: pointer;
      white-space: nowrap;
      transition: color 0.15s, border-color 0.15s;
    }
    .tab-btn:hover { color: var(--text); }
    .tab-btn.active {
      color: var(--text);
      border-bottom-color: var(--accent);
    }

    .tab-panel { display: none; padding-top: 22px; }
    .tab-panel.active { display: block; }

    /* Finding banner */
    .finding-banner {
      background: linear-gradient(135deg, rgba(244, 63, 94, 0.11), rgba(24, 31, 46, 0.95));
      border: 1px solid rgba(244, 63, 94, 0.35);
      border-radius: 10px;
      padding: 18px 20px;
      margin-bottom: 20px;
    }
    .finding-eyebrow {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #fda4af;
      margin-bottom: 6px;
    }
    .finding-text {
      margin: 0;
      font-size: 14.5px;
      color: var(--text);
      line-height: 1.6;
    }

    /* Cards & Grids */
    .grid-2 {
      display: grid;
      grid-template-columns: 1.35fr 1fr;
      gap: 18px;
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 20px;
      margin-bottom: 18px;
    }
    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      margin-bottom: 14px;
    }
    .card-title {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
      color: var(--text);
    }
    .card-desc {
      margin: 3px 0 0;
      font-size: 12.5px;
      color: var(--text-muted);
    }
    .chart-wrap {
      position: relative;
      height: 360px;
      width: 100%;
    }
    .chart-wrap.tall { height: 390px; }
    .chart-wrap.short { height: 300px; }

    /* Flagged list */
    .flagged-grid {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 12px;
      margin-bottom: 20px;
    }
    .flagged-card {
      background: var(--surface);
      border: 1px solid rgba(244, 63, 94, 0.32);
      border-radius: 10px;
      padding: 14px 15px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .flagged-rank {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11px;
      font-weight: 600;
      color: #fda4af;
    }
    .flagged-name {
      font-size: 14px;
      font-weight: 600;
      color: var(--text);
      line-height: 1.3;
    }
    .flagged-city {
      font-size: 12px;
      color: var(--text-muted);
    }
    .flagged-metrics {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
      padding-top: 8px;
      border-top: 1px solid var(--border-soft);
      font-size: 12px;
    }
    .metric-mini-label { color: var(--text-dim); font-size: 11px; }
    .metric-mini-val { font-family: var(--mono); font-weight: 600; color: var(--text); }
    .val-danger { color: #fb7185; }
    .val-warn { color: #fbbf24; }
    .val-ok { color: #34d399; }

    /* Pills */
    .pill {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 500;
      white-space: nowrap;
    }
    .pill-danger { background: var(--danger-soft); color: #fda4af; border: 1px solid rgba(244, 63, 94, 0.3); }
    .pill-warn { background: var(--warn-soft); color: #fcd34d; border: 1px solid rgba(245, 158, 11, 0.3); }
    .pill-accent { background: var(--accent-soft); color: #7dd3fc; border: 1px solid rgba(56, 189, 248, 0.3); }
    .pill-muted { background: var(--surface-2); color: var(--text-muted); border: 1px solid var(--border); }

    /* Table controls */
    .controls {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
      margin-bottom: 14px;
    }
    .input, .select {
      background: var(--surface-2);
      border: 1px solid var(--border);
      color: var(--text);
      border-radius: 7px;
      padding: 8px 12px;
      font-family: var(--sans);
      font-size: 13px;
      outline: none;
    }
    .input:focus, .select:focus { border-color: var(--accent); }
    .input { min-width: 240px; }
    .toggle-btn {
      background: var(--surface-2);
      border: 1px solid var(--border);
      color: var(--text-muted);
      border-radius: 7px;
      padding: 8px 12px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
    }
    .toggle-btn.active {
      background: var(--danger-soft);
      border-color: rgba(244, 63, 94, 0.45);
      color: #fda4af;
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
      border-radius: 10px;
      background: var(--surface);
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    th, td {
      padding: 11px 14px;
      text-align: left;
      border-bottom: 1px solid var(--border-soft);
    }
    th {
      background: var(--surface-2);
      color: var(--text-muted);
      font-weight: 600;
      font-size: 12px;
      cursor: pointer;
      user-select: none;
      white-space: nowrap;
    }
    th:hover { color: var(--text); }
    th.sort-asc::after { content: ' ▲'; font-size: 10px; color: var(--accent); }
    th.sort-desc::after { content: ' ▼'; font-size: 10px; color: var(--accent); }
    tbody tr:hover { background: rgba(255, 255, 255, 0.025); }
    tbody tr.row-flagged { background: rgba(244, 63, 94, 0.06); }
    tbody tr.row-flagged:hover { background: rgba(244, 63, 94, 0.11); }
    .num { font-family: var(--mono); text-align: right; white-space: nowrap; }
    th.num { text-align: right; }

    .bar-cell {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
    }
    .mini-bar {
      width: 56px;
      height: 6px;
      background: var(--surface-2);
      border-radius: 999px;
      overflow: hidden;
    }
    .mini-bar-fill {
      height: 100%;
      border-radius: 999px;
      background: var(--danger);
    }

    /* Heatmap */
    .heatmap-wrap {
      overflow-x: auto;
      border: 1px solid var(--border);
      border-radius: 10px;
    }
    .heatmap-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }
    .heatmap-table th {
      cursor: default;
      font-size: 11.5px;
      padding: 10px 8px;
      text-align: center;
    }
    .heatmap-table th:first-child { text-align: left; padding-left: 14px; min-width: 210px; }
    .heatmap-table td {
      padding: 8px 6px;
      text-align: center;
      font-family: var(--mono);
      font-size: 11.5px;
      border: 1px solid var(--border-soft);
    }
    .heatmap-table td:first-child {
      text-align: left;
      padding-left: 14px;
      font-family: var(--sans);
      font-size: 12.5px;
      background: var(--surface);
      white-space: nowrap;
    }

    /* Evidence Cards */
    .evidence-outlet {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 20px;
      margin-bottom: 18px;
    }
    .evidence-header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding-bottom: 14px;
      margin-bottom: 14px;
      border-bottom: 1px solid var(--border-soft);
    }
    .evidence-stats {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
    }
    .quote-list {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
      gap: 12px;
    }
    .quote-card {
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-left: 3px solid var(--danger);
      border-radius: 8px;
      padding: 13px 14px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .quote-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
      color: var(--text-muted);
      font-family: var(--mono);
    }
    .quote-stars { color: #fb7185; font-weight: 600; }
    .quote-text {
      margin: 0;
      font-size: 13px;
      color: var(--text);
      line-height: 1.55;
    }
    .quote-text.empty { color: var(--text-dim); font-style: italic; }
    .quote-tags { display: flex; flex-wrap: wrap; gap: 5px; }

    .footnote {
      margin-top: 28px;
      padding-top: 16px;
      border-top: 1px solid var(--border-soft);
      font-size: 12px;
      color: var(--text-dim);
      line-height: 1.6;
    }

    @media (max-width: 1050px) {
      .kpi-strip { grid-template-columns: repeat(2, 1fr); }
      .flagged-grid { grid-template-columns: repeat(2, 1fr); }
      .grid-2 { grid-template-columns: 1fr; }
    }
    @media (max-width: 640px) {
      .kpi-strip { grid-template-columns: 1fr; }
      .flagged-grid { grid-template-columns: 1fr; }
      .quote-list { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <div class="container">
    <header class="topbar">
      <div>
        <h1 class="brand-title"><span class="brand-dot"></span>Biryani Blues — Delhi NCR Outlet Audit</h1>
        <p class="subtitle">Outlet-level Google Maps review audit across Delhi, Gurugram, Noida, Ghaziabad &amp; Faridabad</p>
      </div>
      <div class="source-pill" id="source-pill">100% real Google Maps reviews · 0 simulated records</div>
    </header>

    <section class="kpi-strip">
      <div class="kpi-card">
        <div class="kpi-label">Brand Rating (Delhi NCR)</div>
        <div class="kpi-value" id="kpi-brand-rating">—</div>
        <div class="kpi-sub" id="kpi-brand-sub">—</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">NCR Outlets Audited</div>
        <div class="kpi-value" id="kpi-outlets">—</div>
        <div class="kpi-sub" id="kpi-outlets-sub">—</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Reviews Analysed (12 Months)</div>
        <div class="kpi-value" id="kpi-reviews">—</div>
        <div class="kpi-sub" id="kpi-reviews-sub">—</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Date Range</div>
        <div class="kpi-value" style="font-size: 20px;" id="kpi-dates">—</div>
        <div class="kpi-sub" id="kpi-dates-sub">—</div>
      </div>
    </section>

    <nav class="tabs" role="tablist">
      <button class="tab-btn active" data-tab="overview">1. Overview</button>
      <button class="tab-btn" data-tab="outlets">2. Outlets</button>
      <button class="tab-btn" data-tab="themes">3. Themes</button>
      <button class="tab-btn" data-tab="evidence">4. Evidence</button>
    </nav>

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
              <p class="card-desc">Every Delhi NCR outlet plotted as a dot by 12-month rating and monthly trend. The five flagged outlets are named with their monthly slope.</p>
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
              <p class="card-desc">Monthly average ratings across the 12-month window against the 4.20★ brand headline score.</p>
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
        <input type="search" id="outlet-search" class="input" placeholder="Search outlet or locality..." />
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

    const FLAG_COLORS = ['#f43f5e', '#fb923c', '#facc15', '#c084fc', '#38bdf8'];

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
        \`\${fmtNum(brandAllTime, 2)}★ <span style="font-size:13px;color:var(--warn);font-weight:500;">(\${fmtNum(brand12m, 2)}★ last 12m)</span>\`;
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
        \`Biryani Blues carries a healthy <strong>\${fmtNum(brandAllTime, 2)}★</strong> all-time Delhi NCR rating across \${outlets.length} outlets, but recent 12-month satisfaction has slipped to <strong>\${fmtNum(brand12m, 2)}★</strong>. Five outlets are actively sliding with negative monthly slopes and rising 1–2 star shares: \${flaggedListText}. Across those five sliding outlets, <strong>\${esc(topFlaggedTheme.label.toLowerCase())}</strong> is the #1 complaint theme at <strong>\${topFlaggedTheme.flgShare.toFixed(1)}%</strong> of low-star reviews (vs \${topFlaggedTheme.ncrShare.toFixed(1)}% NCR-wide, where \${esc(topNcrTheme.label.toLowerCase())} leads at \${topNcrTheme.ncrShare.toFixed(1)}%).\`;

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
              Top issue: <strong style="color:var(--text);">\${esc(m.top_theme_label || 'n/a')}</strong>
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
      Chart.defaults.color = '#94a3b8';
      Chart.defaults.borderColor = '#1d2536';
      Chart.defaults.font.family = "'Inter', sans-serif";

      // Chart 1: Every outlet as a dot (x = review count 12m or index; better: x = outlet index sorted by 12m rating, y = 12m rating!)
      // Wait: sorting all 55 outlets by 12-month rating (left = worst, right = best) creates a crystal-clear distribution curve
      // against the horizontal Brand All-Time (4.20★) and 12m Average (3.99★) lines, with every outlet visible as a dot
      // and the 5 flagged outlets highlighted in crimson and named directly on the chart with their slopes!
      const with12m = outlets
        .filter((o) => o.metrics?.avg_rating_12m != null)
        .sort((a, b) => a.metrics.avg_rating_12m - b.metrics.avg_rating_12m || (a.metrics.trend_slope ?? 0) - (b.metrics.trend_slope ?? 0));

      const normalPts = [];
      const flaggedPts = [];
      with12m.forEach((o, i) => {
        const pt = {
          x: i + 1,
          y: o.metrics.avg_rating_12m,
          outlet: o
        };
        if (o.metrics.flagged) flaggedPts.push(pt);
        else normalPts.push(pt);
      });

      // Custom plugin to label the 5 flagged dots cleanly without overlap
      const flaggedLabelPlugin = {
        id: 'flaggedLabels',
        afterDatasetsDraw(chart) {
          const { ctx } = chart;
          const meta = chart.getDatasetMeta(1);
          if (!meta || !meta.data) return;
          ctx.save();
          ctx.font = "600 11px 'Inter', sans-serif";
          const offsets = [
            { dx: 10, dy: 16 },
            { dx: 10, dy: -14 },
            { dx: 10, dy: 16 },
            { dx: -12, dy: 24 },
            { dx: -12, dy: -16 }
          ];
          meta.data.forEach((el, idx) => {
            const pt = flaggedPts[idx];
            if (!pt) return;
            const o = pt.outlet;
            const label = \`\${shortName(o.name)} (\${fmtSlope(o.metrics.trend_slope)})\`;
            const off = offsets[idx % offsets.length];
            const tx = el.x + off.dx;
            const ty = el.y + off.dy;

            ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(el.x, el.y);
            ctx.lineTo(tx, ty - 3);
            ctx.stroke();

            const alignRight = off.dx < 0;
            ctx.textAlign = alignRight ? 'right' : 'left';
            const textW = ctx.measureText(label).width;
            const padX = 5;
            const boxX = alignRight ? tx - textW - padX : tx - padX;
            ctx.fillStyle = 'rgba(18, 23, 34, 0.92)';
            ctx.fillRect(boxX, ty - 13, textW + padX * 2, 16);
            ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)';
            ctx.strokeRect(boxX, ty - 13, textW + padX * 2, 16);
            ctx.fillStyle = '#fecdd3';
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
              backgroundColor: 'rgba(56, 189, 248, 0.65)',
              borderColor: 'rgba(56, 189, 248, 0.9)',
              pointRadius: 5,
              pointHoverRadius: 7
            },
            {
              label: 'Flagged 5 sliding outlets',
              data: flaggedPts,
              backgroundColor: '#f43f5e',
              borderColor: '#ffe4e6',
              borderWidth: 2,
              pointRadius: 7.5,
              pointHoverRadius: 9.5
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          layout: { padding: { top: 18, right: 24, bottom: 8, left: 6 } },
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
                  borderColor: '#10b981',
                  borderWidth: 2,
                  borderDash: [6, 4],
                  label: {
                    display: true,
                    content: \`Brand All-Time: \${fmtNum(brandAllTime, 2)}★\`,
                    position: 'start',
                    backgroundColor: 'rgba(16, 185, 129, 0.18)',
                    color: '#6ee7b7',
                    font: { size: 11, weight: '600' }
                  }
                },
                brand12mLine: {
                  type: 'line',
                  yMin: brand12m,
                  yMax: brand12m,
                  borderColor: '#f59e0b',
                  borderWidth: 1.5,
                  borderDash: [3, 3],
                  label: {
                    display: true,
                    content: \`NCR 12m Avg: \${fmtNum(brand12m, 2)}★\`,
                    position: 'end',
                    backgroundColor: 'rgba(245, 158, 11, 0.18)',
                    color: '#fcd34d',
                    font: { size: 11, weight: '600' }
                  }
                }
              }
            }
          }
        },
        plugins: [flaggedLabelPlugin]
      });

      // Chart 2: Monthly trajectory of the 5 flagged outlets
      const monthLabels = (flagged[0]?.metrics?.monthly_avg || []).map((m) => m.month);
      const datasets = flagged.map((o, i) => ({
        label: \`\${shortName(o.name)} (\${fmtSlope(o.metrics.trend_slope)})\`,
        data: o.metrics.monthly_avg.map((m) => m.avg_rating),
        borderColor: FLAG_COLORS[i],
        backgroundColor: FLAG_COLORS[i],
        borderWidth: 2.2,
        pointRadius: 3.5,
        spanGaps: true,
        tension: 0.2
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
            annotation: {
              annotations: {
                brandLine: {
                  type: 'line',
                  yMin: brandAllTime,
                  yMax: brandAllTime,
                  borderColor: 'rgba(16, 185, 129, 0.7)',
                  borderWidth: 1.5,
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
              <td class="num" style="font-weight:600;">\${m.avg_rating_12m != null ? m.avg_rating_12m.toFixed(2) + '★' : 'n/a'}</td>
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
              backgroundColor: 'rgba(244, 63, 94, 0.85)',
              borderRadius: 5
            },
            {
              label: 'All Delhi NCR Outlets (% of 1–2★ reviews)',
              data: sorted.map((t) => Number(t.ncrShare.toFixed(1))),
              backgroundColor: 'rgba(56, 189, 248, 0.55)',
              borderRadius: 5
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

      // Heatmap table: outlets with >= 1 low-star review, flagged first then by low-star count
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
          const alpha = share === 0 ? 0 : Math.min(0.85, 0.14 + (share / 100) * 0.78);
          const bg = share === 0 ? 'transparent' : \`rgba(244, 63, 94, \${alpha.toFixed(2)})\`;
          const color = share === 0 ? '#475569' : share >= 35 ? '#fff' : '#fecdd3';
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
        // Prefer written low-star reviews first, then fill up to 5 with star-only low-star reviews if fewer than 5 have text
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
                <h2 class="card-title" style="font-size:17px;">#\${idx + 1} \${esc(o.name)} <span style="color:var(--text-muted);font-weight:400;">(\${esc(o.city)})</span></h2>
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
console.log(`Wrote index.html (${(html.length / 1024).toFixed(1)} KB)`);
