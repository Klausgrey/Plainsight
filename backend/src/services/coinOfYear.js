// Solana's coin of the year: among CoinGecko's "Solana Meme" coins that launched this
// year, the one whose price rose the most from its first day of trading to its peak.
//
// Why this definition:
//  - CoinGecko's category list is curated, so it skips the fake copies and dead pools
//    that a raw on-chain sort is full of.
//  - "Launched this year" = CoinGecko has no price for it from a year ago, and its first
//    daily price falls in this year.
//  - First day to peak is the number people talk about ("it did 40x"). We also report
//    where it is now, so nobody mistakes the peak for today's price.
//
// It is the same for every wallet, so it is worked out once and kept for a day.
import { cgGet } from './coingecko.js';

const PAGES = 2; // top 500 Solana meme coins by market cap
const MIN_MARKET_CAP = 1_000_000; // skip coins too small to have a real story
const CONCURRENCY = 4;
const TTL_MS = 24 * 60 * 60 * 1000;

let cached = null; // { at, year, value }
let inFlight = null;

export async function getCoinOfYear(year) {
  if (cached && cached.year === year && Date.now() - cached.at < TTL_MS) return cached.value;
  if (!inFlight) {
    inFlight = find(year)
      .then((value) => {
        cached = { at: Date.now(), year, value };
        return value;
      })
      .catch(() => cached?.value ?? null) // keep yesterday's answer if today's lookup fails
      .finally(() => {
        inFlight = null;
      });
  }
  return inFlight;
}

async function find(year) {
  const yearStart = Date.UTC(year, 0, 1);
  const coins = [];
  for (let page = 1; page <= PAGES; page++) {
    const list = await cgGet('/coins/markets', {
      vs_currency: 'usd',
      category: 'solana-meme-coins',
      order: 'market_cap_desc',
      per_page: 250,
      page,
      price_change_percentage: '1y',
    });
    if (!Array.isArray(list) || !list.length) break;
    coins.push(...list);
    if (list.length < 250) break;
  }

  // No price a year ago: it is new. Big enough to matter, and with a real peak.
  const fresh = coins.filter(
    (c) => c.price_change_percentage_1y_in_currency == null && (c.market_cap ?? 0) >= MIN_MARKET_CAP && c.ath > 0 && c.current_price > 0,
  );

  const scored = [];
  let next = 0, failed = 0;
  async function worker() {
    while (next < fresh.length) {
      const c = fresh[next++];
      try {
        const chart = await cgGet(`/coins/${c.id}/market_chart`, { vs_currency: 'usd', days: 'max', interval: 'daily' });
        const first = chart?.prices?.find((p) => p[1] > 0);
        if (!first || first[0] < yearStart) continue; // it existed before this year
        scored.push({ c, launchedAt: first[0], firstPrice: first[1], peak: c.ath / first[1] });
      } catch {
        failed++; // one coin failing does not stop the rest...
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  // ...but many failing means the winner may be wrong: keep yesterday's answer instead.
  if (failed > Math.max(2, fresh.length * 0.1)) throw new Error(`coin of the year: ${failed} of ${fresh.length} charts failed`);
  if (!scored.length) return null;

  scored.sort((a, b) => b.peak - a.peak);
  const { c, launchedAt, firstPrice, peak } = scored[0];

  // The coin's Solana address, so the wrap can tell whether this wallet traded it.
  let address = null;
  try {
    const detail = await cgGet(`/coins/${c.id}`, { localization: false, tickers: false, market_data: false, community_data: false, developer_data: false });
    address = detail?.platforms?.solana || null;
  } catch {
    // Without the address we still show the coin; we just cannot say if you traded it.
  }

  return {
    id: c.id,
    name: c.name,
    symbol: c.symbol?.toUpperCase() ?? null,
    image: c.image ?? null,
    address,
    launchedAt: new Date(launchedAt).toISOString(),
    firstPriceUsd: firstPrice,
    peakPriceUsd: c.ath,
    peakAt: c.ath_date ?? null,
    currentPriceUsd: c.current_price,
    marketCapUsd: c.market_cap ?? null,
    peakMultiple: Math.round(peak * 10) / 10,
    nowMultiple: Math.round((c.current_price / firstPrice) * 100) / 100,
    candidates: fresh.length,
  };
}
