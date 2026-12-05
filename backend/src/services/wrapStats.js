// Pure functions that turn raw CoinGecko data into the wrap. No network or database code here.

const DAY_MS = 24 * 60 * 60 * 1000;
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DUST_USD = 20; // ignore tokens with less than $20 of buys (or sells, for paper hands)
const PAPER_HANDS_MIN_MULTIPLE = 1.5;
export const ATTRIBUTION = 'Data by CoinGecko API';

// Base assets the wallet trades *with*, not *into*. They are counted in trade/volume numbers
// but skipped for per-token stats (FIFO holds, paper hands, tokens touched).
export const QUOTE_MINTS = new Set([
  'So11111111111111111111111111111111111111112', // wrapped SOL
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', // USDC
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', // USDT
]);

// Source: CoinGecko Research, pump.fun wallets, April 2026
export const LADDER = [
  { bucket: 'Made over $1,000', min: 1000, max: Infinity, crowdPct: 5.4 },
  { bucket: 'Made $500 to $1,000', min: 500, max: 1000, crowdPct: 2.8 },
  { bucket: 'Made $1 to $500', min: 1, max: 500, crowdPct: 65.1 },
  { bucket: 'Lost $1 to $500', min: -500, max: -1, crowdPct: 25.2 },
  { bucket: 'Lost $500 to $1,000', min: -1000, max: -500, crowdPct: 0.7 },
  { bucket: 'Lost over $1,000', min: -Infinity, max: -1000, crowdPct: 0.8 },
];

// ---------- helpers ----------

export const num = (v) => {
  const n = typeof v === 'number' ? v : Number.parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};
const round = (n, d = 2) => (n === null || !Number.isFinite(n) ? null : Math.round(n * 10 ** d) / 10 ** d);
const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

// ---------- trades ----------

// Flattens a raw trade (JSON:API item) into what the stats need.
// kind "buy": the wallet received to_token. kind "sell": the wallet gave away from_token.
export function normalizeTrade(raw) {
  const a = raw?.attributes ?? raw ?? {};
  const isBuy = a.kind === 'buy';
  const token = isBuy ? a.to_token_address : a.from_token_address;
  const amount = num(isBuy ? a.to_token_amount : a.from_token_amount);
  const volumeUsd = num(a.volume_in_usd);
  let priceUsd = num(isBuy ? a.price_to_in_usd : a.price_from_in_usd);
  if (!priceUsd && amount > 0) priceUsd = volumeUsd / amount;
  // SOL's dollar price at the moment of the trade, when SOL is one side of it. Network
  // fees are paid in SOL, so this turns them into dollars at that day's price.
  const solUsd =
    a.from_token_address === SOL_MINT ? num(a.price_from_in_usd) : a.to_token_address === SOL_MINT ? num(a.price_to_in_usd) : 0;
  return {
    ts: Date.parse(a.block_timestamp),
    kind: isBuy ? 'buy' : 'sell',
    token,
    amount,
    priceUsd,
    volumeUsd,
    txHash: a.tx_hash ?? null,
    solUsd: solUsd || null,
    dex: typeof a.pool_dex === 'string' ? a.pool_dex : null,
  };
}

export const SOL_MINT = 'So11111111111111111111111111111111111111112';

// Normalized trades inside `year` (UTC) and before `untilMs` (if given), oldest first.
export function prepareTrades(rawTrades, year, untilMs = Infinity) {
  const start = Date.UTC(year, 0, 1);
  const end = Math.min(Date.UTC(year + 1, 0, 1), untilMs);
  return rawTrades
    .filter((t) => !(t?.attributes?.is_anomalous))
    .map(normalizeTrade)
    .filter((t) => Number.isFinite(t.ts) && t.ts >= start && t.ts < end)
    .sort((a, b) => a.ts - b.ts);
}

export function computeNumbers(trades) {
  const monthly = new Array(12).fill(0);
  const hours = new Array(24).fill(0);
  let buyCount = 0;
  let sellCount = 0;
  let volumeUsd = 0;
  let nightTrades = 0;
  const tokens = new Set();

  for (const t of trades) {
    const d = new Date(t.ts);
    monthly[d.getUTCMonth()]++;
    const hour = d.getUTCHours();
    hours[hour]++;
    if (hour < 5) nightTrades++; // 00:00 to 04:59 UTC
    if (t.kind === 'buy') buyCount++;
    else sellCount++;
    volumeUsd += t.volumeUsd;
    if (t.token && !QUOTE_MINTS.has(t.token)) tokens.add(t.token);
  }

  const maxIndex = (arr) => arr.reduce((best, v, i) => (v > arr[best] ? i : best), 0);
  const days = tradeDays(trades);
  return {
    tradeCount: trades.length,
    buyCount,
    sellCount,
    tokensTouched: tokens.size,
    volumeUsd: round(volumeUsd),
    monthly,
    busiestMonth: trades.length ? MONTH_NAMES[maxIndex(monthly)] : null,
    favouriteHourUtc: trades.length ? maxIndex(hours) : null,
    nightTrades,
    activeDays: days.size,
    biggestDay: biggestDay(days),
    longestStreak: longestStreak(days),
    exchanges: computeExchanges(trades),
  };
}

// UTC day ('YYYY-MM-DD') -> { trades, volumeUsd }.
function tradeDays(trades) {
  const days = new Map();
  for (const t of trades) {
    const key = new Date(t.ts).toISOString().slice(0, 10);
    const d = days.get(key) ?? { trades: 0, volumeUsd: 0 };
    d.trades++;
    d.volumeUsd += t.volumeUsd;
    days.set(key, d);
  }
  return days;
}

// The day the most money moved through the wallet.
function biggestDay(days) {
  let best = null;
  for (const [date, d] of days) if (!best || d.volumeUsd > best.volumeUsd) best = { date, ...d };
  return best && { date: best.date, trades: best.trades, volumeUsd: round(best.volumeUsd) };
}

// Most days in a row with at least one trade (UTC days).
function longestStreak(days) {
  const sorted = [...days.keys()].sort();
  let best = null;
  let runStart = null;
  let prev = null;
  for (const day of sorted) {
    const t = Date.parse(day);
    if (prev === null || t - prev !== DAY_MS) runStart = day;
    const len = Math.round((t - Date.parse(runStart)) / DAY_MS) + 1;
    if (!best || len > best.days) best = { days: len, from: runStart, to: day };
    prev = t;
  }
  return best;
}

// CoinGecko pool_dex ids, grouped into the exchange people know (all Raydium pools are Raydium).
const DEX_NAMES = [
  ['pump-fun', 'Pump.fun'],
  ['pumpswap', 'PumpSwap'],
  ['raydium', 'Raydium'],
  ['meteora', 'Meteora'],
  ['orca', 'Orca'],
  ['jupiter', 'Jupiter'],
  ['phoenix', 'Phoenix'],
  ['lifinity', 'Lifinity'],
  ['moonshot', 'Moonshot'],
  ['letsbonk', 'LetsBonk'],
  ['boop', 'Boop'],
];
export function dexName(id) {
  const hit = DEX_NAMES.find(([prefix]) => id === prefix || id.startsWith(`${prefix}-`) || id.startsWith(prefix));
  if (hit) return hit[1];
  return id.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

// Top five exchanges by number of trades.
export function computeExchanges(trades) {
  const by = new Map();
  for (const t of trades) {
    if (!t.dex) continue;
    const name = dexName(t.dex);
    const e = by.get(name) ?? { name, trades: 0, volumeUsd: 0 };
    e.trades++;
    e.volumeUsd += t.volumeUsd;
    by.set(name, e);
  }
  return [...by.values()]
    .sort((a, b) => b.trades - a.trades)
    .slice(0, 5)
    .map((e) => ({ ...e, volumeUsd: round(e.volumeUsd) }));
}

// ---------- FIFO matching ----------

// Per token: match each sell against the oldest open buys. Sells of tokens bought before
// the year (no open buy lot) are left unmatched and tallied separately.
// Returns Map<token, { lots: [{ amount, holdDays, winner }], openLots: [{ amount, ts, priceUsd }],
//   firstBuyAt, realizedUsd, unmatchedAmount, unmatchedProceedsUsd,
//   buyAmount, buyUsd, sellAmount, sellUsd, sellCount }>
export function fifoMatch(trades) {
  const byToken = new Map();
  const entry = (token) => {
    if (!byToken.has(token)) {
      byToken.set(token, {
        queue: [], lots: [], firstBuyAt: null, realizedUsd: 0, matchedCostUsd: 0, matchedProceedsUsd: 0, unmatchedAmount: 0, unmatchedProceedsUsd: 0,
        buyAmount: 0, buyUsd: 0, sellAmount: 0, sellUsd: 0, sellCount: 0,
      });
    }
    return byToken.get(token);
  };

  for (const t of trades) {
    if (!t.token || QUOTE_MINTS.has(t.token) || !(t.amount > 0)) continue;
    const e = entry(t.token);
    if (t.kind === 'buy') {
      e.queue.push({ amount: t.amount, ts: t.ts, priceUsd: t.priceUsd });
      e.buyAmount += t.amount;
      e.buyUsd += t.amount * t.priceUsd;
      if (e.firstBuyAt === null) e.firstBuyAt = t.ts;
      continue;
    }
    e.sellCount++;
    e.sellAmount += t.amount;
    e.sellUsd += t.amount * t.priceUsd;
    let remaining = t.amount;
    while (remaining > 1e-12 && e.queue.length) {
      const lot = e.queue[0];
      const take = Math.min(lot.amount, remaining);
      e.lots.push({
        amount: take,
        holdDays: (t.ts - lot.ts) / DAY_MS,
        winner: t.priceUsd > lot.priceUsd,
      });
      e.realizedUsd += take * (t.priceUsd - lot.priceUsd);
      e.matchedCostUsd += take * lot.priceUsd;
      e.matchedProceedsUsd += take * t.priceUsd;
      lot.amount -= take;
      remaining -= take;
      if (lot.amount <= 1e-12) e.queue.shift();
    }
    if (remaining > 1e-12) {
      e.unmatchedAmount += remaining;
      e.unmatchedProceedsUsd += remaining * t.priceUsd;
    }
  }

  const result = new Map();
  for (const [token, e] of byToken) {
    const { queue, ...rest } = e;
    result.set(token, { ...rest, openLots: queue.map(({ amount, ts, priceUsd }) => ({ amount, ts, priceUsd })) });
  }
  return result;
}

// Tokens the wallet still holds from buys made in the year (needed for unrealized PnL).
export function openPositionTokens(fifo) {
  return [...fifo].filter(([, e]) => e.openLots.length).map(([token]) => token);
}

// Per-token stats for the year only, in the same shape as CoinGecko's token_stats, built from
// the year's trades. Realized PnL is FIFO against the year's buys. A sell with no buy in the year
// behind it (bought earlier) uses CoinGecko's all-time average buy price as its cost, if known,
// and is otherwise left out. Unrealized PnL values the still-open lots at the current price.
export function computeYearTokenStats(fifo, cgTokenStats, currentPrices) {
  const cg = new Map(cgTokenStats.map((s) => [s.address, s]));
  const stats = [];
  for (const [address, e] of fifo) {
    const fallbackBuy = num(cg.get(address)?.average_buy_price_usd);
    let realized = e.realizedUsd;
    let costUsd = e.buyUsd;
    let costAmount = e.buyAmount;
    // Cost and proceeds of only what was sold: the gain % of a call (a buy-back later doesn't change it).
    let soldCost = e.matchedCostUsd, soldProceeds = e.matchedProceedsUsd;
    if (e.unmatchedAmount > 0 && fallbackBuy > 0) {
      soldCost += e.unmatchedAmount * fallbackBuy;
      soldProceeds += e.unmatchedProceedsUsd;
      realized += e.unmatchedProceedsUsd - e.unmatchedAmount * fallbackBuy;
      costUsd += e.unmatchedAmount * fallbackBuy;
      costAmount += e.unmatchedAmount;
    }
    if (!(costAmount > 0)) continue; // only sold, bought before the year, cost unknown: PnL unknowable
    const current = currentPrices[address];
    const unrealized = current > 0
      ? e.openLots.reduce((s, l) => s + l.amount * (current - l.priceUsd), 0)
      : 0;
    stats.push({
      address,
      symbol: cg.get(address)?.symbol ?? null,
      realized_pnl_usd: realized,
      unrealized_pnl_usd: unrealized,
      total_buy_usd: costUsd,
      total_sell_count: e.sellCount,
      average_buy_price_usd: costAmount > 0 ? costUsd / costAmount : null,
      average_sell_price_usd: e.sellAmount > 0 ? e.sellUsd / e.sellAmount : null,
      sold_cost_usd: soldCost,
      sold_proceeds_usd: soldProceeds,
    });
  }
  return stats;
}

// Days a token was held: amount-weighted average of its closed lots; if none were closed,
// days since the oldest still-open buy. null if the token has no buys in the year.
export function tokenDaysHeld(fifoEntry, nowMs) {
  if (!fifoEntry) return null;
  const { lots, openLots } = fifoEntry;
  const closedAmount = lots.reduce((s, l) => s + l.amount, 0);
  if (closedAmount > 0) {
    return round(lots.reduce((s, l) => s + l.holdDays * l.amount, 0) / closedAmount, 1);
  }
  if (openLots.length) return round((nowMs - openLots[0].ts) / DAY_MS, 1);
  return null;
}

export function computeHoldScore(fifo) {
  const winners = [];
  const losers = [];
  for (const { lots } of fifo.values()) {
    for (const l of lots) (l.winner ? winners : losers).push(l.holdDays);
  }
  const avgWinner = avg(winners);
  const avgLoser = avg(losers);
  // The score compares winners with losers, so it needs both. Otherwise score is null and
  // status says why: "no_sells" (no sell matched a 2026 buy), "only_winners" or "only_losers".
  let score = null;
  let status = 'ok';
  if (avgWinner === null && avgLoser === null) status = 'no_sells';
  else if (avgLoser === null) status = 'only_winners';
  else if (avgWinner === null) status = 'only_losers';
  else score = avgWinner + avgLoser > 0 ? Math.round((100 * avgWinner) / (avgWinner + avgLoser)) : 50;
  return {
    score,
    status,
    avgWinnerHoldDays: round(avgWinner, 1),
    avgLoserHoldDays: round(avgLoser, 1),
  };
}

// Average hold across every closed lot (for the trader type), in days, or null.
export function averageHoldDays(fifo) {
  const all = [];
  for (const { lots } of fifo.values()) for (const l of lots) all.push(l.holdDays);
  return avg(all);
}

// ---------- PnL based stats ----------

// Totals over the year's per-token stats (output of computeYearTokenStats).
export function computePnl(yearTokenStats) {
  let realized = 0;
  let unrealized = 0;
  for (const s of yearTokenStats) {
    realized += num(s.realized_pnl_usd);
    unrealized += num(s.unrealized_pnl_usd);
  }
  const realizedUsd = round(realized);
  const unrealizedUsd = round(unrealized);
  return { realizedUsd, unrealizedUsd, totalUsd: round(realizedUsd + unrealizedUsd) };
}

export function computeLadder(realizedUsd) {
  if (realizedUsd > -1 && realizedUsd < 1) return { bucket: 'flat', crowdPct: null };
  const tier = realizedUsd >= 1
    ? LADDER.find((t) => t.min >= 1 && realizedUsd >= t.min && realizedUsd < t.max)
    : LADDER.find((t) => t.max <= -1 && realizedUsd <= t.max && realizedUsd > t.min);
  return { bucket: tier.bucket, crowdPct: tier.crowdPct };
}

const gainPctOf = (s) => {
  const cost = num(s.sold_cost_usd), proceeds = num(s.sold_proceeds_usd);
  if (cost > 0 && proceeds > 0) return (proceeds / cost - 1) * 100;
  const buy = num(s.average_buy_price_usd);
  const sell = num(s.average_sell_price_usd);
  return buy > 0 && sell > 0 ? (sell / buy - 1) * 100 : null;
};

export function computeTopCalls(tokenStats, fifo, nowMs, limit = 5) {
  return tokenStats
    .filter((s) => num(s.realized_pnl_usd) > 0 && num(s.total_buy_usd) >= DUST_USD)
    .map((s) => ({ s, gainPct: gainPctOf(s) }))
    .filter((x) => x.gainPct !== null)
    .sort((a, b) => b.gainPct - a.gainPct)
    .slice(0, limit)
    .map(({ s, gainPct }) => ({
      symbol: s.symbol ?? null,
      address: s.address,
      gainPct: round(gainPct, 1),
      profitUsd: round(num(s.realized_pnl_usd)),
      daysHeld: tokenDaysHeld(fifo.get(s.address), nowMs),
    }));
}

// The token with the most 2026 trading volume (any outcome), or null. A fallback for when
// topCalls is empty. pnlUsd is realized + unrealized, or null if its cost basis is unknown.
export function computeMostTraded(trades, tokenStats, symbolsByAddress) {
  const byToken = new Map();
  for (const t of trades) {
    if (!t.token || QUOTE_MINTS.has(t.token)) continue;
    const e = byToken.get(t.token) ?? { volumeUsd: 0, tradeCount: 0 };
    e.volumeUsd += t.volumeUsd;
    e.tradeCount++;
    byToken.set(t.token, e);
  }
  let best = null;
  for (const [address, e] of byToken) {
    if (!best || e.volumeUsd > best.volumeUsd) best = { address, ...e };
  }
  if (!best) return null;
  const stats = tokenStats.find((s) => s.address === best.address);
  return {
    symbol: symbolsByAddress.get(best.address) ?? null,
    address: best.address,
    volumeUsd: round(best.volumeUsd),
    tradeCount: best.tradeCount,
    pnlUsd: stats ? round(num(stats.realized_pnl_usd) + num(stats.unrealized_pnl_usd)) : null,
  };
}

// The token with the lowest realized PnL. null if no token lost money.
// lossPct and lossUsd are positive magnitudes ("lost 87%", "lost $1,234").
export function computeWorstToken(tokenStats, fifo, nowMs) {
  let worst = null;
  for (const s of tokenStats) {
    if (!worst || num(s.realized_pnl_usd) < num(worst.realized_pnl_usd)) worst = s;
  }
  if (!worst || num(worst.realized_pnl_usd) >= 0) return null;

  const gainPct = gainPctOf(worst);
  const entry = fifo.get(worst.address);
  return {
    symbol: worst.symbol ?? null,
    address: worst.address,
    lossPct: gainPct === null ? null : round(Math.abs(Math.min(gainPct, 0)), 1),
    lossUsd: round(Math.abs(num(worst.realized_pnl_usd))),
    daysHeld: tokenDaysHeld(entry, nowMs),
    firstBuyAt: entry?.firstBuyAt ? new Date(entry.firstBuyAt).toISOString() : null,
  };
}

// Tokens with realized PnL > 0 divided by tokens with at least one sell.
// Coins sold in the year, and how many of them made money.
export function computeWinRecord(tokenStats) {
  const sold = tokenStats.filter((s) => num(s.total_sell_count) > 0);
  const wins = sold.filter((s) => num(s.realized_pnl_usd) > 0).length;
  return sold.length ? { wins, sold: sold.length, pct: Math.round((100 * wins) / sold.length) } : null;
}

export function computeWinRate(tokenStats) {
  const r = computeWinRecord(tokenStats);
  return r ? r.wins / r.sold : 0;
}

// ---------- paper hands ----------

// Per token sold in the year: total amount sold, USD received, average sell price.
// Dust sells (under $20 in total) are ignored.
export function soldTokens(trades) {
  const sums = new Map();
  for (const t of trades) {
    if (t.kind !== 'sell' || !t.token || QUOTE_MINTS.has(t.token) || !(t.amount > 0)) continue;
    const s = sums.get(t.token) ?? { amount: 0, usd: 0 };
    s.amount += t.amount;
    s.usd += t.amount * t.priceUsd;
    sums.set(t.token, s);
  }
  const result = new Map();
  for (const [token, s] of sums) {
    if (s.usd >= DUST_USD && s.amount > 0) {
      result.set(token, { amount: s.amount, avgSellPriceUsd: s.usd / s.amount });
    }
  }
  return result;
}

// Average 2026 buy price per token (USD), from the trades themselves.
export function averageBuyPrices(trades) {
  const sums = new Map();
  for (const t of trades) {
    if (t.kind !== 'buy' || !t.token || !(t.amount > 0) || !(t.priceUsd > 0)) continue;
    const s = sums.get(t.token) ?? { amount: 0, usd: 0 };
    s.amount += t.amount;
    s.usd += t.amount * t.priceUsd;
    sums.set(t.token, s);
  }
  return new Map([...sums].map(([token, s]) => [token, s.usd / s.amount]));
}

export function computePaperHands(sold, currentPrices, symbolsByAddress, buyPrices = new Map()) {
  let best = null;
  for (const [token, s] of sold) {
    const current = currentPrices[token];
    if (!(current > 0) || !(s.avgSellPriceUsd > 0)) continue;
    const multiple = current / s.avgSellPriceUsd;
    if (!best || multiple > best.multiple) best = { token, multiple, current, ...s };
  }
  if (!best || best.multiple <= PAPER_HANDS_MIN_MULTIPLE) return null;
  return {
    symbol: symbolsByAddress.get(best.token) ?? null,
    address: best.token,
    boughtAt: buyPrices.get(best.token) ?? null, // average 2026 buy price, null if bought before 2026
    soldAt: best.avgSellPriceUsd, // average sell price in USD (kept unrounded: memecoin prices are tiny)
    nowAt: best.current, // CoinGecko's price today
    multiple: round(best.multiple, 2),
    leftOnTableUsd: round(best.amount * (best.current - best.avgSellPriceUsd)),
  };
}

// ---------- trader type and verdict ----------

export function computeTraderType({ holdScore, avgHoldDays, tradeCount, realizedUsd, winRate, worstToken }) {
  if (holdScore.score !== null && holdScore.score < 35) return 'Exit Liquidity Enjoyer';
  if (avgHoldDays !== null && avgHoldDays < 1 && tradeCount > 500) return 'Degen Speedrunner';
  if (realizedUsd > 0 && winRate > 0.5) return 'Certified Chef';
  if (worstToken?.daysHeld > 30) return 'Bag Holder Supreme';
  return 'Vibes Trader';
}

export const computeVerdict = (totalUsd) => (totalUsd > 0 ? 'COOK' : 'COPE');

// ---------- assembly ----------

// `dataUntil`: trades at or after this time (ms) are not included. Defaults to `now`.
export function emptyWrap({ wallet, year, now, dataUntil = now }) {
  return {
    wallet,
    year,
    generatedAt: new Date(now).toISOString(),
    dataUntil: new Date(dataUntil).toISOString(),
    empty: true,
    attribution: ATTRIBUTION,
    numbers: null,
    pnl: null,
    ladder: null,
    topCalls: [],
    mostTraded: null,
    worstToken: null,
    holdScore: null,
    paperHands: null,
    traderType: null,
    verdict: null,
  };
}

// `trades`: output of prepareTrades. `pnl`: output of fetchWalletPnl. `currentPrices`: { address: usd }.
export function buildWrap({ wallet, year, pnl, trades, sold, currentPrices, now, dataUntil = now }) {
  if (!trades.length) return emptyWrap({ wallet, year, now, dataUntil });

  // CoinGecko's token_stats are all-time: used only for symbols and as a fallback cost basis.
  // Quote assets (SOL, USDC, USDT) are what the wallet trades with: kept out of per-token stats.
  const cgTokenStats = (pnl.tokenStats ?? []).filter(
    (s) => (!s.network || s.network === 'solana') && !QUOTE_MINTS.has(s.address),
  );
  const symbolsByAddress = new Map(cgTokenStats.map((s) => [s.address, s.symbol]));

  const numbers = computeNumbers(trades);
  const fifo = fifoMatch(trades);
  const tokenStats = computeYearTokenStats(fifo, cgTokenStats, currentPrices);
  const pnlTotals = computePnl(tokenStats);
  const holdScore = computeHoldScore(fifo);
  const worstToken = computeWorstToken(tokenStats, fifo, now);
  const traderType = computeTraderType({
    holdScore,
    avgHoldDays: averageHoldDays(fifo),
    tradeCount: numbers.tradeCount,
    realizedUsd: pnlTotals.realizedUsd,
    winRate: computeWinRate(tokenStats),
    worstToken,
  });

  return {
    wallet,
    year,
    generatedAt: new Date(now).toISOString(),
    dataUntil: new Date(dataUntil).toISOString(),
    empty: false,
    attribution: ATTRIBUTION,
    numbers,
    pnl: pnlTotals,
    ladder: computeLadder(pnlTotals.realizedUsd),
    topCalls: computeTopCalls(tokenStats, fifo, now),
    mostTraded: computeMostTraded(trades, tokenStats, symbolsByAddress),
    worstToken,
    holdScore,
    paperHands: computePaperHands(sold, currentPrices, symbolsByAddress, averageBuyPrices(trades)),
    traderType,
    verdict: computeVerdict(pnlTotals.totalUsd),
    winRecord: computeWinRecord(tokenStats),
  };
}
