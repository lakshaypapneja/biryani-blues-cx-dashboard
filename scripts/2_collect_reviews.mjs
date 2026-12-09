import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');

function loadEnvFallback() {
  const candidates = [
    path.join(ROOT, '.env'),
    path.resolve(ROOT, '..', 'bluetokai-cx-dashboard', '.env'),
  ];
  const env = { ...process.env };
  for (const p of candidates) {
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, 'utf8').split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue;
      const idx = trimmed.indexOf('=');
      const k = trimmed.slice(0, idx).trim();
      const v = trimmed.slice(idx + 1).trim();
      if (!env[k] && v) env[k] = v;
    }
  }
  return env;
}

const ENV = loadEnvFallback();

async function pickBestApifyToken(tokens) {
  const budgets = [];
  for (let i = 0; i < tokens.length; i++) {
    const res = await fetch(`https://api.apify.com/v2/users/me/limits?token=${encodeURIComponent(tokens[i])}`);
    if (!res.ok) continue;
    const j = await res.json();
    const max = j?.data?.limits?.maxMonthlyUsageUsd ?? 0;
    const used = j?.data?.current?.monthlyUsageUsd ?? 0;
    budgets.push({ index: i + 1, token: tokens[i], used, max, remaining: max - used });
  }
  budgets.sort((a, b) => b.remaining - a.remaining);
  return budgets[0];
}

async function resolveMissingPlace(outlet, placesKey) {
  if (!placesKey) return outlet;
  const query = `Biryani Blues ${outlet.locality} ${outlet.street_address || ''} ${outlet.city}`;
  const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': placesKey,
      'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.googleMapsUri,places.rating,places.userRatingCount',
    },
    body: JSON.stringify({ textQuery: query, maxResultCount: 3 }),
  });
  if (!res.ok) {
    console.warn(`Places lookup failed for ${outlet.name}: ${res.status}`);
    return outlet;
  }
  const data = await res.json();
  const match = (data.places || []).find((p) =>
    (p.displayName?.text || '').toLowerCase().includes('biryani blues')
  );
  if (match) {
    console.log(`Resolved ${outlet.name} via Places API -> ${match.googleMapsUri} (${match.rating}*, ${match.userRatingCount} reviews)`);
    return {
      ...outlet,
      google_maps_url: match.googleMapsUri || outlet.google_maps_url,
      place_id: match.id || null,
      places_rating: match.rating ?? null,
      places_review_count: match.userRatingCount ?? null,
    };
  }
  return outlet;
}

async function runApifyChunk(chunk, chunkIdx, totalChunks, token, maxReviews) {
  const startUrls = chunk.map((o) => ({
    url: o.google_maps_url,
    userData: { outlet_id: o.id },
  }));

  const input = {
    startUrls,
    maxReviews,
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
    throw new Error(`Chunk ${chunkIdx} start failed: ${startRes.status} ${await startRes.text()}`);
  }
  const runInfo = (await startRes.json()).data;
  console.log(`Started chunk ${chunkIdx}/${totalChunks}: run=${runInfo.id} (${chunk.length} outlets)`);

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
    console.log(`  Chunk ${chunkIdx}/${totalChunks}: status=${status} | cost=$${usageUsd.toFixed(4)}`);
  }

  if (status !== 'SUCCEEDED') {
    throw new Error(`Chunk ${chunkIdx} ended with status ${status}`);
  }

  // Fetch dataset items
  const itemsRes = await fetch(
    `https://api.apify.com/v2/datasets/${datasetId}/items?token=${encodeURIComponent(token)}&clean=true&format=json`
  );
  if (!itemsRes.ok) {
    throw new Error(`Dataset fetch failed for chunk ${chunkIdx}: ${itemsRes.status}`);
  }
  const items = await itemsRes.json();
  console.log(`  Chunk ${chunkIdx}/${totalChunks}: fetched ${items.length} items`);
  return { items, usageUsd, runId: runInfo.id };
}

async function main() {
  const rawPath = path.join(DATA_DIR, 'outlets_raw.json');
  let outlets = JSON.parse(fs.readFileSync(rawPath, 'utf8'));

  // Resolve any missing Google Maps URL via Places API
  const placesKey = ENV.GOOGLE_PLACES_API_KEY || '';
  for (let i = 0; i < outlets.length; i++) {
    if (!outlets[i].google_maps_url) {
      outlets[i] = await resolveMissingPlace(outlets[i], placesKey);
    }
  }
  fs.writeFileSync(rawPath, JSON.stringify(outlets, null, 2));

  const tokens = (ENV.APIFY_TOKENS || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!tokens.length) throw new Error('APIFY_TOKENS not found');
  const chosen = await pickBestApifyToken(tokens);
  if (!chosen || chosen.remaining < 1.0) {
    throw new Error('No Apify token with sufficient credit');
  }
  console.log(`Using Apify Token #${chosen.index} ($${chosen.remaining.toFixed(2)} remaining)`);

  const toScrape = outlets.filter((o) => o.google_maps_url);
  const CHUNK_SIZE = 19; // 3 chunks of ~18-19 outlets in parallel for speed
  const chunks = [];
  for (let i = 0; i < toScrape.length; i += CHUNK_SIZE) {
    chunks.push(toScrape.slice(i, i + CHUNK_SIZE));
  }

  const MAX_REVIEWS = 120;
  console.log(`Scraping up to ${MAX_REVIEWS} newest reviews per outlet across ${toScrape.length} outlets in ${chunks.length} parallel chunks...`);

  const results = await Promise.all(
    chunks.map((chunk, idx) => runApifyChunk(chunk, idx + 1, chunks.length, chosen.token, MAX_REVIEWS))
  );

  const allItems = results.flatMap((r) => r.items);
  const totalCost = results.reduce((s, r) => s + r.usageUsd, 0);
  console.log(`\nDone! Total raw items: ${allItems.length} | Total cost: $${totalCost.toFixed(4)}`);

  // Sanitize personal fields before saving
  const sanitized = allItems.map((r) => ({
    search_url: r.url || r.searchString || null,
    cid: r.cid || null,
    place_id: r.placeId || null,
    title: r.title || null,
    total_score: r.totalScore ?? null,
    reviews_count: r.reviewsCount ?? null,
    review_id: r.reviewId || null,
    stars: r.stars ?? r.rating ?? null,
    published_at: r.publishedAtDate || null,
    publish_at_relative: r.publishAt || null,
    text: r.textTranslated || r.text || '',
    original_text: r.text || '',
    original_language: r.originalLanguage || null,
    owner_reply_text: r.responseFromOwnerText || null,
    error: r.error || null,
  }));

  fs.writeFileSync(path.join(DATA_DIR, 'raw_reviews.json'), JSON.stringify(sanitized, null, 2));
  console.log(`Saved sanitized raw reviews to data/raw_reviews.json`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
