// Glue between CoinGecko, the stats and the cache.
import { fetchWalletPnl, fetchWalletTrades, fetchTokenPrices } from './coingecko.js';
import { prepareTrades, soldTokens, fifoMatch, openPositionTokens, buildWrap, emptyWrap } from './wrapStats.js';
import { getFreshWrap, upsertWrap } from '../db/wraps.js';

export const WRAP_YEAR = 2026;
const CACHE_HOURS = 12;
// Trades younger than this are left out: CoinGecko's data on them may not have settled yet,
// and it keeps the wrap stable while someone is still trading.
const TRADE_DELAY_HOURS = 24;
const HOUR_MS = 60 * 60 * 1000;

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
  // Whole minute: the trades endpoint takes minute precision.
  const cutoff = Math.floor((now - TRADE_DELAY_HOURS * HOUR_MS) / 60_000) * 60_000;
  const dataUntil = Math.min(Date.UTC(year + 1, 0, 1), cutoff);

  if (dataUntil <= yearStart) {
    // Too early in the year for any settled trades.
    const wrap = emptyWrap({ wallet, year, now, dataUntil: yearStart });
    await upsertWrap(wallet, year, wrap, 0);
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
  const currentPrices = priceTokens.size ? await fetchTokenPrices([...priceTokens]) : {};

  const wrap = buildWrap({ wallet, year, pnl, trades, sold, currentPrices, now, dataUntil });
  await upsertWrap(wallet, year, wrap, trades.length);
  return wrap;
}
