import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');

const THEME_RULES = [
  {
    key: 'late_delivery',
    label: 'Late delivery',
    regex: /\b(late|delay|delayed|delays|slow|hours?|waiting|waited|wait\s+time|took\s+(so\s+|too\s+)?long|never\s+delivered|not\s+delivered|do\s+not\s+deliver|on\s+time|delivery\s+time|1\s*hr|2\s*hr|(30|45|60|90)\s*min(ute)?s?|forever|dispatch|take\s+too\s+long|takes\s+forever)\b/i,
  },
  {
    key: 'cold_food',
    label: 'Cold food',
    regex: /\b(cold|lukewarm|not\s+hot|chilled|reheat|reheated|microwave(d)?|freezer|frozen|not\s+fresh|ice\s+cold)\b/i,
  },
  {
    key: 'wrong_or_missing_item',
    label: 'Wrong or missing item',
    regex: /\b(wrong|missing|missed|forgot|forgotten|incomplete|different\s+(item|order|biryani|dish)|didn'?t\s+(send|give|receive|deliver)|not\s+(received|included|sent)|mixed\s+up|instead\s+of|without\s+(raita|salan|gulab|chutney|spoon|cutlery)|no\s+(raita|salan|spoon|cutlery)|item\s+missing|order\s+wrong|sent\s+veg|sent\s+non[\s-]?veg)\b/i,
  },
  {
    key: 'portion_size',
    label: 'Portion size',
    regex: /\b(portion|quantity|less\s+(quantity|food|rice|chicken|mutton|paneer|pieces?)|small\s+(portion|quantity|size|box|bowl)|tiny|half\s+empty|barely\s+any|only\s+(one|two|1|2)\s+pieces?|shrink|not\s+enough|less\s+pieces?|very\s+less|hardly\s+any|no\s+chicken\s+pieces?|no\s+mutton\s+pieces?|no\s+paneer|only\s+rice|just\s+rice)\b/i,
  },
  {
    key: 'packaging_leak',
    label: 'Packaging leak',
    regex: /\b(leak|leaked|leaking|spill|spilled|spilling|packaging|package|packed|broken\s+(seal|box|container|handi|pot)|damaged|torn|messy|oil\s+all\s+over|unsealed|spilt|spillage)\b/i,
  },
  {
    key: 'hygiene',
    label: 'Hygiene',
    regex: /\b(hygiene|unhygienic|dirty|hair|insect|cockroach|bug|worm|fly|flies|smell|smelling|smelly|rotten|spoiled|stale|sour|acidic|stink|food\s+poison|stomach|sick|uncooked|raw(\s+(chicken|mutton|rice|meat|biryani))?|undercooked|filthy|cleanliness|unclean|plastic\s+in|stone\s+in|mold|mould|bad\s+smell|foul|non[\s-]?veg\s+in\s+veg|veg\s+non\s+mix)\b/i,
  },
  {
    key: 'staff_behaviour',
    label: 'Staff behaviour',
    regex: /\b(staff|rude|behaviour|behavior|attitude|arrogant|unprofessional|manager|cashier|waiter|server|service\s+(is|was)\s+(very\s+)?(bad|worst|pathetic|poor|terrible|horrible|slow)|worst\s+service|bad\s+service|poor\s+service|pathetic\s+service|horrible\s+service|no\s+manner|misbehav|disrespect|ignore|ignored|unhelpful|customer\s+care|customer\s+service|support|not\s+responding|hospitality)\b/i,
  },
  {
    key: 'refund_or_payment',
    label: 'Refund or payment',
    regex: /\b(refund|payment|paid|money|charge|charged|overcharg|bill|billing|cheated|fraud|scam(med|ming)?|deducted|wallet|upi|card|cash|compensation|voucher|coupon|waste\s+of\s+money|money\s+wasted|not\s+worth|rip\s*off|extra\s+charge)\b/i,
  },
];

function classifyThemes(text) {
  if (!text || !text.trim()) return [];
  const matched = [];
  for (const rule of THEME_RULES) {
    if (rule.regex.test(text)) matched.push(rule.key);
  }
  return matched;
}

// Ordinary least squares slope of y vs x
function olsSlope(points) {
  if (points.length < 2) return null;
  const n = points.length;
  let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
  for (const [x, y] of points) {
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumXX += x * x;
  }
  const denom = n * sumXX - sumX * sumX;
  if (denom === 0) return null;
  return (n * sumXY - sumX * sumY) / denom;
}

function round(val, decimals = 2) {
  if (val == null || Number.isNaN(val)) return null;
  const f = 10 ** decimals;
  return Math.round(val * f) / f;
}

function main() {
  const rawOutlets = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'outlets_stage2.json'), 'utf8'));

  // Determine exact 365-day (last 12 months) window ending at max review date
  const allDates = rawOutlets.flatMap((o) => o.reviews.map((r) => r.date)).filter(Boolean).sort();
  const maxDateStr = allDates[allDates.length - 1]; // e.g. 2026-12-09
  const maxD = new Date(`${maxDateStr}T00:00:00Z`);
  const cutoffD = new Date(maxD);
  cutoffD.setUTCFullYear(cutoffD.getUTCFullYear() - 1);
  const cutoffDateStr = cutoffD.toISOString().slice(0, 10); // e.g. 2025-12-09

  const maxYear = Number(maxDateStr.slice(0, 4));
  const maxMonth = Number(maxDateStr.slice(5, 7));

  // Build monthly buckets spanning the 12-month window (2025-12 .. 2026-12)
  const months12 = [];
  for (let offset = 12; offset >= 0; offset--) {
    const d = new Date(Date.UTC(maxYear, maxMonth - 1 - offset, 1));
    const ym = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    months12.push(ym);
  }

  console.log(`12-month analysis window: ${cutoffDateStr} to ${maxDateStr} (${months12[0]} .. ${months12[months12.length - 1]})`);

  // Clean HTML entities/tags from review text and dedupe per outlet
  function cleanText(t) {
    return (t || '')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ')
      .trim();
  }

  // First pass: filter reviews to 12-month window, dedupe cleanly, and tag themes on 1-2 star reviews
  const processed = rawOutlets.map((o) => {
    const seen = new Set();
    const reviews12m = [];
    for (const r of o.reviews) {
      if (!r.date || r.date < cutoffDateStr || r.date > maxDateStr) continue;
      const text = cleanText(r.text || '');
      const key = `${r.date}|${r.rating}|${text.toLowerCase().slice(0, 60)}`;
      if (text && seen.has(key)) continue;
      if (text) seen.add(key);
      reviews12m.push({
        rating: r.rating,
        date: r.date,
        text,
        themes: r.rating <= 2 ? classifyThemes(text) : [],
        source: r.source || 'google_maps',
      });
    }
    reviews12m.sort((a, b) => b.date.localeCompare(a.date));

    return {
      id: o.id,
      name: o.name,
      full_address: o.full_address,
      locality: o.locality,
      city: o.city,
      google_maps_url: o.google_maps_url,
      store_locator_url: o.store_locator_url,
      all_time_rating: o.all_time_rating,
      total_review_count: o.total_review_count,
      reviews: reviews12m,
    };
  });

  // Compute brand-wide NCR averages (both all-time weighted & 12-month review-level)
  const all12mReviews = processed.flatMap((o) => o.reviews);
  const brandAvg12m = all12mReviews.length
    ? all12mReviews.reduce((s, r) => s + r.rating, 0) / all12mReviews.length
    : null;

  const outletsWithAllTime = processed.filter((o) => o.all_time_rating != null && (o.total_review_count || 0) > 0);
  const totalAllTimeReviews = outletsWithAllTime.reduce((s, o) => s + o.total_review_count, 0);
  const brandAllTimeWeighted = totalAllTimeReviews
    ? outletsWithAllTime.reduce((s, o) => s + o.all_time_rating * o.total_review_count, 0) / totalAllTimeReviews
    : null;
  const brandAllTimeSimple = outletsWithAllTime.length
    ? outletsWithAllTime.reduce((s, o) => s + o.all_time_rating, 0) / outletsWithAllTime.length
    : null;

  console.log(`Brand NCR all-time rating (weighted across ${totalAllTimeReviews.toLocaleString()} reviews): ${round(brandAllTimeWeighted, 2)}★ (simple avg: ${round(brandAllTimeSimple, 2)}★)`);
  console.log(`Brand NCR 12-month rating (across ${all12mReviews.length} analysed reviews): ${round(brandAvg12m, 2)}★`);

  // Second pass: compute per-outlet metrics
  for (const o of processed) {
    const revs = o.reviews;
    const n = revs.length;
    const avg12m = n ? revs.reduce((s, r) => s + r.rating, 0) / n : null;
    const lowRevs = revs.filter((r) => r.rating <= 2);
    const lowCount = lowRevs.length;
    const lowShare = n ? (lowCount / n) * 100 : null;

    // Monthly series across the 12 months
    const monthly = months12.map((ym, idx) => {
      const mRevs = revs.filter((r) => r.date.startsWith(ym));
      const mCount = mRevs.length;
      const mAvg = mCount ? mRevs.reduce((s, r) => s + r.rating, 0) / mCount : null;
      const mLow = mRevs.filter((r) => r.rating <= 2).length;
      const mLowShare = mCount ? (mLow / mCount) * 100 : null;
      return {
        month: ym,
        month_index: idx,
        review_count: mCount,
        avg_rating: round(mAvg, 2),
        low_star_count: mLow,
        low_star_share: round(mLowShare, 1),
      };
    });

    const activeMonths = monthly.filter((m) => m.review_count > 0);
    const ratingPoints = activeMonths.map((m) => [m.month_index, m.avg_rating]);
    const lowSharePoints = activeMonths.map((m) => [m.month_index, m.low_star_share]);

    const trendSlope = olsSlope(ratingPoints); // stars per month
    const lowShareSlope = olsSlope(lowSharePoints); // percentage points per month

    // Also compute split-half low-star share change (recent half of active reviews vs earlier half)
    let lowShareHalfDelta = null;
    if (n >= 4) {
      const chrono = [...revs].sort((a, b) => a.date.localeCompare(b.date));
      const mid = Math.floor(chrono.length / 2);
      const early = chrono.slice(0, mid);
      const recent = chrono.slice(mid);
      const earlyShare = (early.filter((r) => r.rating <= 2).length / early.length) * 100;
      const recentShare = (recent.filter((r) => r.rating <= 2).length / recent.length) * 100;
      lowShareHalfDelta = recentShare - earlyShare;
    }

    // Theme shares of low-star reviews
    const themeCounts = {};
    const themeShares = {};
    for (const rule of THEME_RULES) {
      const cnt = lowRevs.filter((r) => r.themes.includes(rule.key)).length;
      themeCounts[rule.key] = cnt;
      themeShares[rule.key] = lowCount > 0 ? round((cnt / lowCount) * 100, 1) : null;
    }

    // Top theme (highest count > 0)
    let topThemeKey = null;
    let topThemeCount = 0;
    for (const rule of THEME_RULES) {
      if (themeCounts[rule.key] > topThemeCount) {
        topThemeCount = themeCounts[rule.key];
        topThemeKey = rule.key;
      }
    }
    const topThemeLabel = topThemeKey ? THEME_RULES.find((r) => r.key === topThemeKey).label : null;

    o.metrics = {
      review_count_12m: n,
      active_months_12m: activeMonths.length,
      avg_rating_12m: round(avg12m, 2),
      low_star_count_12m: lowCount,
      low_star_share_12m: round(lowShare, 1),
      trend_slope: round(trendSlope, 3),
      low_star_slope: round(lowShareSlope, 2),
      low_star_half_delta: round(lowShareHalfDelta, 1),
      gap_vs_brand_12m: avg12m != null && brandAvg12m != null ? round(avg12m - brandAvg12m, 2) : null,
      gap_vs_brand_all_time: avg12m != null && brandAllTimeWeighted != null ? round(avg12m - brandAllTimeWeighted, 2) : null,
      gap_vs_own_all_time: avg12m != null && o.all_time_rating != null ? round(avg12m - o.all_time_rating, 2) : null,
      theme_counts: themeCounts,
      theme_shares: themeShares,
      top_theme_key: topThemeKey,
      top_theme_label: topThemeLabel,
      monthly_avg: monthly,
      deterioration_score: null,
      deterioration_rank: null,
      flagged: false,
    };
  }

  // Rank outlets by deterioration: combine negative slope + rising 1-2 star share
  // Eligible for flagging: >= 10 reviews in 12m, >= 5 active months (avoids 3-month noise),
  // and actively below their own all-time rating
  const eligible = processed.filter(
    (o) =>
      o.metrics.review_count_12m >= 10 &&
      o.metrics.active_months_12m >= 5 &&
      o.metrics.trend_slope != null &&
      o.metrics.low_star_slope != null
  );

  // Deterioration index (0-100): transparent composite combining:
  //   40% negative monthly rating slope (stars/month decline)
  //   35% rising 1-2 star share (monthly pp/mo slope + split-half shift)
  //   25% current decay severity (1-2 star share + drop below own all-time rating)
  // Only outlets with >= 10 reviews across >= 5 active months and BOTH negative slope
  // AND rising 1-2 star share are eligible to be flagged as deteriorating.
  for (const o of processed) {
    const m = o.metrics;
    if (m.trend_slope == null || m.low_star_slope == null || m.review_count_12m < 4) continue;
    const negSlopeNorm = Math.min(1, Math.max(0, -m.trend_slope) / 0.5); // 0.5 stars/mo = max
    const risingSlopeNorm = Math.min(1, Math.max(0, m.low_star_slope) / 12.0); // +12pp/mo = max
    const risingHalfNorm = Math.min(1, Math.max(0, m.low_star_half_delta || 0) / 50.0); // +50pp = max
    const risingNorm = 0.65 * risingSlopeNorm + 0.35 * risingHalfNorm;
    const lowShareNorm = Math.min(1, (m.low_star_share_12m || 0) / 45.0);
    const dropBelowAllTime = Math.min(1, Math.max(0, (o.all_time_rating || brandAllTimeWeighted) - (m.avg_rating_12m || 5)) / 0.8);
    const severityNorm = 0.5 * lowShareNorm + 0.5 * dropBelowAllTime;

    const isActivelySliding = m.trend_slope < 0 && (m.low_star_slope > 0 || (m.low_star_half_delta || 0) > 0);
    const score = isActivelySliding
      ? (0.38 * negSlopeNorm + 0.32 * risingNorm + 0.30 * severityNorm) * 100
      : (0.20 * negSlopeNorm + 0.15 * risingNorm + 0.15 * severityNorm) * 100;
    m.deterioration_score = round(score, 1);
  }

  // Sort eligible outlets (multi-month sample, below brand 12m avg prioritized among sliding outlets)
  const rankedCandidates = [...eligible].sort((a, b) => {
    const aSliding = a.metrics.trend_slope < 0 && (a.metrics.low_star_slope > 0 || (a.metrics.low_star_half_delta || 0) > 0) ? 1 : 0;
    const bSliding = b.metrics.trend_slope < 0 && (b.metrics.low_star_slope > 0 || (b.metrics.low_star_half_delta || 0) > 0) ? 1 : 0;
    if (bSliding !== aSliding) return bSliding - aSliding;
    return (b.metrics.deterioration_score ?? -999) - (a.metrics.deterioration_score ?? -999);
  });

  console.log('\nAll eligible multi-month outlets ranked by deterioration:');
  rankedCandidates.forEach((o, i) => {
    const m = o.metrics;
    const lowWithText = o.reviews.filter((r) => r.rating <= 2 && r.text.trim().length > 0).length;
    console.log(
      `${String(i + 1).padStart(2)}. ${o.name.padEnd(40)} [${o.city.padEnd(9)}] | n=${String(m.review_count_12m).padStart(2)} | all=${o.all_time_rating}★ -> 12m=${m.avg_rating_12m}★ | low=${m.low_star_share_12m}% (txt=${lowWithText}) | slope=${m.trend_slope}/mo | lowSlope=${m.low_star_slope}pp/mo | halfΔ=${m.low_star_half_delta}pp | score=${m.deterioration_score} | top=${m.top_theme_label}`
    );
  });

  // Flag the five worst
  const flagged5 = rankedCandidates.slice(0, 5);
  flagged5.forEach((o, idx) => {
    o.metrics.flagged = true;
    o.metrics.deterioration_rank = idx + 1;
  });
  rankedCandidates.slice(5).forEach((o, idx) => {
    o.metrics.deterioration_rank = idx + 6;
  });

  // Theme summary across NCR and across the 5 flagged outlets
  const allLow = all12mReviews.filter((r) => r.rating <= 2);
  const flaggedLow = flagged5.flatMap((o) => o.reviews.filter((r) => r.rating <= 2));

  console.log(`\nNCR-wide low-star theme breakdown (n=${allLow.length} low-star reviews):`);
  for (const rule of THEME_RULES) {
    const ncrCnt = allLow.filter((r) => r.themes.includes(rule.key)).length;
    const flgCnt = flaggedLow.filter((r) => r.themes.includes(rule.key)).length;
    console.log(
      `  ${rule.label.padEnd(24)} | NCR: ${String(ncrCnt).padStart(3)} (${round((ncrCnt / allLow.length) * 100, 1)}%) | Flagged 5: ${String(flgCnt).padStart(2)} (${round((flgCnt / flaggedLow.length) * 100, 1)}%)`
    );
  }
  const untaggedNcr = allLow.filter((r) => r.themes.length === 0).length;
  console.log(`  Unclassified / no text   | NCR: ${untaggedNcr} (${round((untaggedNcr / allLow.length) * 100, 1)}%)`);

  // Save data/outlets.json as clean array of outlet objects (one object per outlet with reviews nested inside)
  fs.writeFileSync(path.join(DATA_DIR, 'outlets.json'), JSON.stringify(processed, null, 2));
  console.log(`\nSaved ${processed.length} outlets to data/outlets.json`);
}

main();
