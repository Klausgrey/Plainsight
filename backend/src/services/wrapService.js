// Glue between CoinGecko, the stats and the cache.
import { fetchWalletPnl, fetchWalletTrades, fetchTokenPrices, fetchTokenLogos } from './coingecko.js';
import { prepareTrades, soldTokens, fifoMatch, openPositionTokens, buildWrap, emptyWrap } from './wrapStats.js';
import { getFreshWrap, upsertWrap } from '../db/wraps.js';
import { fetchNetworkFees } from './solana.js';
import { getCoinOfYear } from './coinOfYear.js';

export const WRAP_YEAR = 2026;
const CACHE_HOURS = 12;
// Trades younger than this are left out: CoinGecko's data on them may not have settled yet,
// and it keeps the wrap stable while someone is still trading.
const TRADE_DELAY_HOURS = 24;
const HOUR_MS = 60 * 60 * 1000;

// Concurrent requests for the same wallet share one build instead of each hitting CoinGecko.
const inFlight = new Map();
// A build can take many CoinGecko calls and a lot of memory: only a few run at once.
const MAX_BUILDS = 3;
// The database is only a cache: if it is down, wraps still get built and served.
const cacheRead = (wallet, year) => getFreshWrap(wallet, year, CACHE_HOURS).catch((e) => { console.error('cache read failed:', e.message); return null; });
const cacheWrite = (wallet, year, wrap, n) => upsertWrap(wallet, year, wrap, n).catch((e) => console.error('cache write failed:', e.message));

export async function getWrap(wallet, year = WRAP_YEAR) {
  const cached = await cacheRead(wallet, year);
  if (cached) return { ...cached, cached: true };

  const key = `${wallet}:${year}`;
  if (!inFlight.has(key)) {
    if (inFlight.size >= MAX_BUILDS) {
      throw Object.assign(new Error('Lots of people are making their Wrapped right now. Try again in a minute.'), { status: 503 });
    }
    inFlight.set(key, buildAndStore(wallet, year).finally(() => inFlight.delete(key)));
  }
  const fresh = await inFlight.get(key);
  return { ...fresh, cached: false };
}

async function buildAndStore(wallet, year) {
  const now = Date.now();
  const yearStart = Date.UTC(year, 0, 1);
  // Whole minute: the trades endpoint takes minute precision.
  const cutoff = Math.floor((now - TRADE_DELAY_HOURS * HOUR_MS) / 60_000) * 60_000;
  const dataUntil = Math.min(Date.UTC(year + 1, 0, 1), cutoff);

  if (dataUntil <= yearStart) {
    // Too early in the year for any settled trades.
    const wrap = emptyWrap({ wallet, year, now, dataUntil: yearStart });
    await cacheWrite(wallet, year, wrap, 0);
    return wrap;
  }

  const [pnl, rawTrades] = await Promise.all([
    fetchWalletPnl(wallet),
    fetchWalletTrades(wallet, yearStart, dataUntil),
  ]);

  const trades = prepareTrades(rawTrades, year, dataUntil);
  const sold = soldTokens(trades);
  // Prices for paper hands (sold tokens) and unrealized PnL (tokens still held from 2026 buys).
  const priceTokens = new Set([...sold.keys(), ...openPositionTokens(fifoMatch(trades))]);
  // Prices, on-chain fees and the coin of the year are independent: fetch them together.
  // Fees and the coin of the year are extras: if either fails, the wrap goes out without it.
  const [currentPrices, fees, coin] = await Promise.all([
    priceTokens.size ? fetchTokenPrices([...priceTokens]) : {},
    trades.length ? fetchNetworkFees(trades).catch(() => null) : null,
    getCoinOfYear(year).catch(() => null),
  ]);

  const wrap = buildWrap({ wallet, year, pnl, trades, sold, currentPrices, now, dataUntil });
  if (!wrap.empty) {
    wrap.fees = fees;
    wrap.coinOfYear = coin && {
      ...coin,
      yourTrades: coin.address ? trades.filter((t) => t.token === coin.address).length : null,
    };
    // Logos for every coin the story shows, from CoinGecko's tokens/multi, in one round trip.
    wrap.logos = await fetchTokenLogos(shownTokens(wrap)).catch(() => ({}));
  }
  await cacheWrite(wallet, year, wrap, trades.length);
  return wrap;
}

// Every token address a wrap mentions (top calls, biggest win and loss, paper hands...).
function shownTokens(wrap) {
  const found = new Set();
  const walk = (v, key) => {
    if (Array.isArray(v)) v.forEach((x) => walk(x, key));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, k);
    else if ((key === 'address' || key === 'token') && typeof v === 'string' && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v)) found.add(v);
  };
  walk({ ...wrap, logos: undefined });
  return [...found];
}
