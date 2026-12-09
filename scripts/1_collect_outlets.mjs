import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const SITEMAPS = [
  { city: 'Delhi', url: 'https://restaurants.biryaniblues.com/files/enterprise/sitemap/google/93115/delhi/new_delhi.xml.gz' },
  { city: 'Gurugram', url: 'https://restaurants.biryaniblues.com/files/enterprise/sitemap/google/93115/haryana/gurgaon.xml.gz' },
  { city: 'Faridabad', url: 'https://restaurants.biryaniblues.com/files/enterprise/sitemap/google/93115/haryana/faridabad.xml.gz' },
  { city: 'Noida', url: 'https://restaurants.biryaniblues.com/files/enterprise/sitemap/google/93115/uttar_pradesh/noida.xml.gz' },
  { city: 'Greater Noida', url: 'https://restaurants.biryaniblues.com/files/enterprise/sitemap/google/93115/uttar_pradesh/greater_noida.xml.gz' },
  { city: 'Ghaziabad', url: 'https://restaurants.biryaniblues.com/files/enterprise/sitemap/google/93115/uttar_pradesh/ghaziabad.xml.gz' },
];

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

async function fetchOutletDetails(url, sitemapCity) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const html = await res.text();

  let lb = null;
  const ldMatches = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  for (const m of ldMatches) {
    try {
      const parsed = JSON.parse(m[1].trim());
      const items = Array.isArray(parsed) ? parsed : [parsed];
      const found = items.find((x) => x['@type'] === 'LocalBusiness' || x['@type'] === 'Restaurant');
      if (found) {
        lb = found;
        break;
      }
    } catch {
      // ignore malformed JSON-LD block
    }
  }

  const cidMatch = html.match(/https?:\/\/maps\.google\.com\/maps\?cid=\d+/);
  const googleMapsUrl = cidMatch ? cidMatch[0].replace(/^http:/, 'https:') : null;

  // Also grab store_id from URL
  const idMatch = url.match(/-(\d+)\/Home$/i);
  const storeId = idMatch ? idMatch[1] : url.split('/').slice(-2, -1)[0];

  const addrObj = lb && Array.isArray(lb.address) ? lb.address[0] : lb?.address || {};
  const street = decodeHtml(addrObj.streetAddress || '');
  const locality = decodeHtml(addrObj.addressLocality || '');
  const region = decodeHtml(addrObj.addressRegion || '');
  const postalCode = decodeHtml(addrObj.postalCode || '');

  // Build clean full address
  const addressParts = [street, locality, region, postalCode].filter(Boolean);
  const fullAddress = addressParts.join(', ');

  // Extract H1 or title if it has a specific outlet subtitle
  const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const rawH1 = h1Match ? decodeHtml(h1Match[1].replace(/<[^>]+>/g, '')) : '';

  // Clean outlet name: "Biryani Blues - <Locality>" (disambiguated later if duplicate localities exist)
  const baseName = locality ? `Biryani Blues - ${locality}` : (rawH1 || lb?.name || 'Biryani Blues');

  // Normalize city bucket for Delhi NCR reporting
  let city = sitemapCity;
  if (sitemapCity === 'Greater Noida') {
    city = 'Noida';
  }
  const subCity = sitemapCity;

  const lat = lb?.geo?.latitude ? Number(lb.geo.latitude) : null;
  const lng = lb?.geo?.longitude ? Number(lb.geo.longitude) : null;
  const locatorRating = lb?.aggregateRating?.ratingValue != null ? Number(lb.aggregateRating.ratingValue) : null;
  const locatorReviewCount = lb?.aggregateRating?.reviewCount != null ? Number(lb.aggregateRating.reviewCount) : null;

  return {
    id: `bb-${storeId}`,
    store_id: storeId,
    name: baseName,
    raw_h1: rawH1 || null,
    locality: locality || subCity,
    city,
    sub_city: subCity,
    street_address: street || null,
    postal_code: postalCode || null,
    full_address: fullAddress,
    lat,
    lng,
    store_locator_url: url,
    google_maps_url: googleMapsUrl,
    locator_rating: locatorRating,
    locator_review_count: locatorReviewCount,
  };
}

async function main() {
  const outletUrls = [];
  const seen = new Set();

  for (const sm of SITEMAPS) {
    const res = await fetch(sm.url);
    if (!res.ok) throw new Error(`Failed sitemap ${sm.url}: ${res.status}`);
    const xml = gunzipSync(Buffer.from(await res.arrayBuffer())).toString('utf8');
    const homes = [...new Set([...xml.matchAll(/<loc>(https:\/\/restaurants\.biryaniblues\.com\/[^<]+\/Home)<\/loc>/g)].map((m) => m[1]))].sort();
    console.log(`${sm.city}: ${homes.length} outlets`);
    for (const u of homes) {
      if (!seen.has(u)) {
        seen.add(u);
        outletUrls.push({ city: sm.city, url: u });
      }
    }
  }

  console.log(`Total unique Delhi NCR outlet URLs: ${outletUrls.length}`);

  const outlets = [];
  const CONCURRENCY = 6;
  for (let i = 0; i < outletUrls.length; i += CONCURRENCY) {
    const batch = outletUrls.slice(i, i + CONCURRENCY);
    const results = await Promise.all(
      batch.map(async ({ city, url }) => {
        try {
          return await fetchOutletDetails(url, city);
        } catch (err) {
          console.error(`Failed ${url}:`, err.message);
          return null;
        }
      })
    );
    for (const r of results) {
      if (r) outlets.push(r);
    }
    console.log(`Fetched ${Math.min(i + CONCURRENCY, outletUrls.length)}/${outletUrls.length}`);
  }

  // Disambiguate duplicate outlet names (e.g. multiple outlets in same locality)
  const nameCounts = new Map();
  for (const o of outlets) {
    nameCounts.set(o.name, (nameCounts.get(o.name) || 0) + 1);
  }
  for (const o of outlets) {
    if (nameCounts.get(o.name) > 1) {
      // Pick a short distinguishing token from street_address or sub_city
      const hint = (o.street_address || '').split(',')[0].trim();
      const shortHint = hint.length > 28 ? hint.slice(0, 28).trim() : hint;
      o.name = shortHint ? `${o.name} (${shortHint})` : `${o.name} (${o.store_id})`;
    }
  }

  // Sort by city then name
  outlets.sort((a, b) => a.city.localeCompare(b.city) || a.name.localeCompare(b.name));

  const outPath = path.join(DATA_DIR, 'outlets_raw.json');
  fs.writeFileSync(outPath, JSON.stringify(outlets, null, 2));

  const missingMaps = outlets.filter((o) => !o.google_maps_url);
  console.log(`\nSaved ${outlets.length} outlets to ${outPath}`);
  console.log(`Outlets with Google Maps CID URL: ${outlets.length - missingMaps.length}/${outlets.length}`);
  if (missingMaps.length) {
    console.log('Missing Maps URL:', missingMaps.map((o) => o.name));
  }

  const byCity = {};
  for (const o of outlets) {
    byCity[o.city] = (byCity[o.city] || 0) + 1;
  }
  console.log('By city:', byCity);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
