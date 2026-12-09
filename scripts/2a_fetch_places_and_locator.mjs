import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');

function loadEnvFallback() {
  const candidates = [
    path.join(ROOT, '.env'),
    path.resolve(ROOT, '..', 'bluetokai-cx-dashboard', '.env'),
    path.resolve(ROOT, '..', 'vmart-cx-dashboard', '.env'),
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
const PLACES_KEY = ENV.GOOGLE_PLACES_API_KEY;
if (!PLACES_KEY) {
  console.error('GOOGLE_PLACES_API_KEY not found');
  process.exit(1);
}

function decodeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseDdMmYyyy(s) {
  const m = (s || '').trim().match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (!m) return null;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

async function fetchLocatorReviews(url) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' },
    });
    if (!res.ok) return [];
    const html = await res.text();
    const items = [...html.matchAll(/<li class="review-list-item">([\s\S]*?)<\/li>/gi)];
    const reviews = [];
    for (const m of items) {
      const block = m[1];
      const dateM = block.match(/class="posted-time">([^<]+)</i);
      const rateM = block.match(/class="rating_text">(\d+(?:\.\d+)?)</i);
      const textM = block.match(/class="rated-text">([\s\S]*?)<\/p>/i);
      const isoDate = dateM ? parseDdMmYyyy(dateM[1]) : null;
      const rating = rateM ? Number(rateM[1]) : null;
      const text = textM ? decodeHtml(textM[1].replace(/<[^>]+>/g, '')) : '';
      if (rating != null && isoDate) {
        reviews.push({
          rating,
          date: isoDate,
          text,
          source: 'store_locator_google_sync',
        });
      }
    }
    return reviews;
  } catch {
    return [];
  }
}

function haversineKm(lat1, lng1, lat2, lng2) {
  if (lat1 == null || lng1 == null || lat2 == null || lng2 == null) return 999;
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function fetchPlacesData(outlet) {
  const query = `Biryani Blues ${outlet.locality} ${outlet.street_address || ''} ${outlet.sub_city || outlet.city}`;
  const body = {
    textQuery: query,
    maxResultCount: 5,
  };
  if (outlet.lat != null && outlet.lng != null) {
    body.locationBias = {
      circle: {
        center: { latitude: outlet.lat, longitude: outlet.lng },
        radius: 3000.0,
      },
    };
  }

  const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': PLACES_KEY,
      'X-Goog-FieldMask':
        'places.id,places.displayName,places.formattedAddress,places.location,places.googleMapsUri,places.rating,places.userRatingCount,places.reviews',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    console.warn(`Places API error for ${outlet.name}: ${res.status}`);
    return null;
  }
  const data = await res.json();
  const candidates = (data.places || []).filter((p) =>
    (p.displayName?.text || '').toLowerCase().includes('biryani blues')
  );
  if (!candidates.length) return null;

  // Prefer exact CID match if we have one in google_maps_url
  const cidMatch = (outlet.google_maps_url || '').match(/cid=(\d+)/);
  if (cidMatch) {
    const exact = candidates.find((p) => (p.googleMapsUri || '').includes(cidMatch[1]));
    if (exact) return exact;
  }

  // Otherwise pick closest candidate within 3 km
  candidates.sort((a, b) => {
    const da = haversineKm(outlet.lat, outlet.lng, a.location?.latitude, a.location?.longitude);
    const db = haversineKm(outlet.lat, outlet.lng, b.location?.latitude, b.location?.longitude);
    return da - db;
  });
  const best = candidates[0];
  const dist = haversineKm(outlet.lat, outlet.lng, best.location?.latitude, best.location?.longitude);
  if (dist > 4.0 && outlet.lat != null) {
    console.warn(`Closest Places match for ${outlet.name} is ${dist.toFixed(1)}km away (${best.formattedAddress}) - skipping`);
    return null;
  }
  return best;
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
  const outlets = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'outlets_raw.json'), 'utf8'));
  console.log(`Fetching Google Places API + Store Locator reviews for ${outlets.length} outlets...`);

  const enriched = [];
  const CONCURRENCY = 5;
  for (let i = 0; i < outlets.length; i += CONCURRENCY) {
    const batch = outlets.slice(i, i + CONCURRENCY);
    const results = await Promise.all(
      batch.map(async (o) => {
        const [place, locRevs] = await Promise.all([
          fetchPlacesData(o),
          fetchLocatorReviews(o.store_locator_url),
        ]);

        const placesRevs = (place?.reviews || []).map((r) => ({
          rating: r.rating ?? null,
          date: r.publishTime ? r.publishTime.slice(0, 10) : null,
          text: (r.text?.text || r.originalText?.text || '').trim(),
          source: 'google_places_api',
        })).filter((r) => r.rating != null && r.date);

        const combined = dedupeReviews([...placesRevs, ...locRevs]);

        return {
          ...o,
          place_id: place?.id || o.place_id || null,
          google_maps_url: o.google_maps_url || place?.googleMapsUri || null,
          all_time_rating: place?.rating ?? o.locator_rating ?? null,
          total_review_count: place?.userRatingCount ?? o.locator_review_count ?? null,
          reviews: combined,
        };
      })
    );
    enriched.push(...results);
    console.log(`Processed ${Math.min(i + CONCURRENCY, outlets.length)}/${outlets.length}`);
  }

  const totalRevs = enriched.reduce((s, o) => s + o.reviews.length, 0);
  const lowStarRevs = enriched.reduce((s, o) => s + o.reviews.filter((r) => r.rating <= 2).length, 0);
  const matchedPlaces = enriched.filter((o) => o.place_id).length;

  console.log(`\nMatched Places API: ${matchedPlaces}/${enriched.length}`);
  console.log(`Total reviews collected: ${totalRevs} (1-2 star: ${lowStarRevs})`);

  // Show lowest-rated outlets by all-time rating
  const sorted = [...enriched].filter((o) => o.all_time_rating != null).sort((a, b) => a.all_time_rating - b.all_time_rating);
  console.log('\nLowest 15 outlets by all-time Google rating:');
  for (const o of sorted.slice(0, 15)) {
    const low = o.reviews.filter((r) => r.rating <= 2).length;
    console.log(`  ${o.all_time_rating}★ (${o.total_review_count} total) | ${o.reviews.length} fetched (${low} low) | ${o.name} [${o.city}]`);
  }

  fs.writeFileSync(path.join(DATA_DIR, 'outlets_stage1.json'), JSON.stringify(enriched, null, 2));
  console.log('\nSaved data/outlets_stage1.json');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
