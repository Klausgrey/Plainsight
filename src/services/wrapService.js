// Glue between CoinGecko, the stats and the cache.
import { fetchWalletPnl, fetchWalletTrades, fetchTokenPrices } from './coingecko.js';
import { prepareTrades, soldTokens, buildWrap } from './wrapStats.js';
import { getFreshWrap, upsertWrap } from '../db/wraps.js';

export const WRAP_YEAR = 2026;
const CACHE_HOURS = 12;

// Concurrent requests for the same wallet share one build instead of each hitting CoinGecko.
const inFlight = new Map();

export async function getWrap(wallet, year = WRAP_YEAR) {
  const cached = await getFreshWrap(wallet, year, CACHE_HOURS);
  if (cached) return { ...cached, cached: true };

  const key = `${wallet}:${year}`;
  if (!inFlight.has(key)) {
    inFlight.set(key, buildAndStore(wallet, year).finally(() => inFlight.delete(key)));
  }
  const fresh = await inFlight.get(key);
  return { ...fresh, cached: false };
}

async function buildAndStore(wallet, year) {
  const now = Date.now();
  const yearStart = Date.UTC(year, 0, 1);
  const yearEnd = Math.min(Date.UTC(year + 1, 0, 1), now);

  const [pnl, rawTrades] = await Promise.all([
    fetchWalletPnl(wallet),
    fetchWalletTrades(wallet, yearStart, yearEnd),
  ]);

  const trades = prepareTrades(rawTrades, year);
  const sold = soldTokens(trades);
  const currentPrices = sold.size ? await fetchTokenPrices([...sold.keys()]) : {};

  const wrap = buildWrap({ wallet, year, pnl, trades, sold, currentPrices, now });
  await upsertWrap(wallet, year, wrap, trades.length);
  return wrap;
}
