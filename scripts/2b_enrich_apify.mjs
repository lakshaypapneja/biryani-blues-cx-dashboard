import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');

function getWorkingApifyToken() {
  const candidates = [
    path.resolve(ROOT, '..', 'citykart-cx-dashboard', '.env'),
    path.resolve(ROOT, '..', 'vishal-mega-mart-dashboard', '.env'),
  ];
  for (const p of candidates) {
    if (!fs.existsSync(p)) continue;
    const txt = fs.readFileSync(p, 'utf8');
    const m = txt.match(/^APIFY_TOKEN=(.*)$/m);
    if (m && m[1].trim()) return m[1].trim();
  }
  return null;
}

function dedupeReviews(reviews) {
  const seen = new Set();
  const out = [];
  for (const r of reviews) {
    const normText = (r.text || '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 60);
    const key = `${r.date}|${r.rating}|${normText}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(r);
  }
  out.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  return out;
}

async function main() {
  const token = getWorkingApifyToken();
  if (!token) {
    console.log('No working Apify token found; skipping Stage 2B.');
    return;
  }

  const limRes = await fetch(`https://api.apify.com/v2/users/me/limits?token=${encodeURIComponent(token)}`);
  const limJson = await limRes.json();
  const remaining = (limJson?.data?.limits?.maxMonthlyUsageUsd ?? 0) - (limJson?.data?.current?.monthlyUsageUsd ?? 0);
  console.log(`Apify token remaining: $${remaining.toFixed(2)}`);
  if (remaining < 0.05) {
    console.log('Insufficient remaining credit; skipping Stage 2B.');
    return;
  }

  const outlets = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'outlets_stage1.json'), 'utf8'));

  // Select top 18 priority outlets (lowest all-time rating + highest low-star share in Stage 1)
  const scored = outlets
    .filter((o) => o.google_maps_url && (o.total_review_count || 0) >= 20)
    .map((o) => {
      const low = o.reviews.filter((r) => r.rating <= 2).length;
      const avg = o.reviews.length ? o.reviews.reduce((s, r) => s + r.rating, 0) / o.reviews.length : 5;
      // Higher priority score = worse rating / more low-star reviews
      const priority = (5 - (o.all_time_rating || 4.5)) * 3 + (5 - avg) * 2 + low * 0.8;
      return { o, priority, low, avg };
    })
    .sort((a, b) => b.priority - a.priority);

  const targets = scored.slice(0, 18).map((x) => x.o);
  console.log(`Selected ${targets.length} priority outlets for deep newest-review pull (maxReviews=22 each):`);
  for (const t of targets) {
    console.log(`  - ${t.name} [${t.city}] (${t.all_time_rating}★, ${t.total_review_count} total)`);
  }

  const input = {
    startUrls: targets.map((o) => ({
      url: o.google_maps_url,
      userData: { outlet_id: o.id },
    })),
    maxReviews: 22,
    reviewsSort: 'newest',
    language: 'en',
    personalData: false,
  };

  const startRes = await fetch(
    `https://api.apify.com/v2/acts/compass~google-maps-reviews-scraper/runs?token=${encodeURIComponent(token)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }
  );
  if (!startRes.ok) {
    console.error(`Apify start failed: ${startRes.status} ${await startRes.text()}`);
    return;
  }

  const runInfo = (await startRes.json()).data;
  console.log(`Started Apify run ${runInfo.id}`);

  let status = runInfo.status;
  let usageUsd = 0;
  let datasetId = runInfo.defaultDatasetId;
  while (!['SUCCEEDED', 'FAILED', 'ABORTED', 'TIMED-OUT'].includes(status)) {
    await new Promise((r) => setTimeout(r, 10000));
    const pollRes = await fetch(
      `https://api.apify.com/v2/actor-runs/${runInfo.id}?token=${encodeURIComponent(token)}`
    );
    const pollData = (await pollRes.json()).data;
    status = pollData.status;
    usageUsd = pollData.usageTotalUsd || 0;
    datasetId = pollData.defaultDatasetId || datasetId;
    console.log(`  status=${status} | cost=$${usageUsd.toFixed(4)}`);
  }

  const itemsRes = await fetch(
    `https://api.apify.com/v2/datasets/${datasetId}/items?token=${encodeURIComponent(token)}&clean=true&format=json`
  );
  const items = await itemsRes.json();
  console.log(`Fetched ${items.length} Apify items (status=${status}, cost=$${usageUsd.toFixed(4)})`);

  // Map items back to outlets by CID or placeId
  const byCid = new Map();
  const byPlaceId = new Map();
  for (const o of outlets) {
    const m = (o.google_maps_url || '').match(/cid=(\d+)/);
    if (m) byCid.set(m[1], o);
    if (o.place_id) byPlaceId.set(o.place_id, o);
  }

  let added = 0;
  for (const r of items) {
    if (r.error) continue;
    const stars = r.stars ?? r.rating ?? null;
    const pub = r.publishedAtDate ? String(r.publishedAtDate).slice(0, 10) : null;
    if (stars == null || !pub) continue;

    let outlet = null;
    if (r.cid && byCid.has(String(r.cid))) outlet = byCid.get(String(r.cid));
    else if (r.placeId && byPlaceId.has(r.placeId)) outlet = byPlaceId.get(r.placeId);
    else if (r.url) {
      const m = r.url.match(/cid=(\d+)/);
      if (m && byCid.has(m[1])) outlet = byCid.get(m[1]);
    }
    if (!outlet) continue;

    if (r.totalScore != null) outlet.all_time_rating = Number(r.totalScore);
    if (r.reviewsCount != null) outlet.total_review_count = Number(r.reviewsCount);

    outlet.reviews.push({
      rating: Number(stars),
      date: pub,
      text: (r.textTranslated || r.text || '').trim(),
      source: 'google_maps_apify',
    });
    added++;
  }

  for (const o of outlets) {
    o.reviews = dedupeReviews(o.reviews);
  }

  const totalRevs = outlets.reduce((s, o) => s + o.reviews.length, 0);
  const lowRevs = outlets.reduce((s, o) => s + o.reviews.filter((r) => r.rating <= 2).length, 0);
  console.log(`Merged ${added} Apify reviews -> Total unique reviews: ${totalRevs} (1-2 star: ${lowRevs})`);

  fs.writeFileSync(path.join(DATA_DIR, 'outlets_stage2.json'), JSON.stringify(outlets, null, 2));
  console.log('Saved data/outlets_stage2.json');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
