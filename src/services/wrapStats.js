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
  return {
    ts: Date.parse(a.block_timestamp),
    kind: isBuy ? 'buy' : 'sell',
    token,
    amount,
    priceUsd,
    volumeUsd,
  };
}

// Normalized trades inside `year` (UTC), oldest first.
export function prepareTrades(rawTrades, year) {
  const start = Date.UTC(year, 0, 1);
  const end = Date.UTC(year + 1, 0, 1);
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
  };
}

// ---------- FIFO matching ----------

// Per token: match each sell against the oldest open buys. Sells of tokens bought before
// the year (no open buy lot) are left unmatched.
// Returns Map<token, { lots: [{ amount, holdDays, winner }], openLots: [{ amount, ts }], firstBuyAt }>
export function fifoMatch(trades) {
  const byToken = new Map();
  const entry = (token) => {
    if (!byToken.has(token)) byToken.set(token, { queue: [], lots: [], firstBuyAt: null });
    return byToken.get(token);
  };

  for (const t of trades) {
    if (!t.token || QUOTE_MINTS.has(t.token) || !(t.amount > 0)) continue;
    const e = entry(t.token);
    if (t.kind === 'buy') {
      e.queue.push({ amount: t.amount, ts: t.ts, priceUsd: t.priceUsd });
      if (e.firstBuyAt === null) e.firstBuyAt = t.ts;
      continue;
    }
    let remaining = t.amount;
    while (remaining > 1e-12 && e.queue.length) {
      const lot = e.queue[0];
      const take = Math.min(lot.amount, remaining);
      e.lots.push({
        amount: take,
        holdDays: (t.ts - lot.ts) / DAY_MS,
        winner: t.priceUsd > lot.priceUsd,
      });
      lot.amount -= take;
      remaining -= take;
      if (lot.amount <= 1e-12) e.queue.shift();
    }
  }

  const result = new Map();
  for (const [token, e] of byToken) {
    result.set(token, {
      lots: e.lots,
      openLots: e.queue.map(({ amount, ts }) => ({ amount, ts })),
      firstBuyAt: e.firstBuyAt,
    });
  }
  return result;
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
  let score = 50;
  if (avgWinner !== null && avgLoser !== null && avgWinner + avgLoser > 0) {
    score = Math.round((100 * avgWinner) / (avgWinner + avgLoser));
  }
  return {
    score,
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

export function computePnl(pnl) {
  const realizedUsd = round(num(pnl.totalRealizedPnlUsd));
  const unrealizedUsd = round(num(pnl.totalUnrealizedPnlUsd));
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
export function computeWinRate(tokenStats) {
  const sold = tokenStats.filter((s) => num(s.total_sell_count) > 0);
  if (!sold.length) return 0;
  return tokenStats.filter((s) => num(s.realized_pnl_usd) > 0).length / sold.length;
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

export function computePaperHands(sold, currentPrices, symbolsByAddress) {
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
    soldAt: best.avgSellPriceUsd, // average sell price in USD (kept unrounded: memecoin prices are tiny)
    multiple: round(best.multiple, 2),
    leftOnTableUsd: round(best.amount * (best.current - best.avgSellPriceUsd)),
  };
}

// ---------- trader type and verdict ----------

export function computeTraderType({ holdScore, avgHoldDays, tradeCount, realizedUsd, winRate, worstToken }) {
  if (holdScore.score < 35) return 'Exit Liquidity Enjoyer';
  if (avgHoldDays !== null && avgHoldDays < 1 && tradeCount > 500) return 'Degen Speedrunner';
  if (realizedUsd > 0 && winRate > 0.5) return 'Certified Chef';
  if (worstToken?.daysHeld > 30) return 'Bag Holder Supreme';
  return 'Vibes Trader';
}

export const computeVerdict = (totalUsd) => (totalUsd > 0 ? 'COOK' : 'COPE');

// ---------- assembly ----------

export function emptyWrap({ wallet, year, now }) {
  return {
    wallet,
    year,
    generatedAt: new Date(now).toISOString(),
    empty: true,
    attribution: ATTRIBUTION,
    numbers: null,
    pnl: null,
    ladder: null,
    topCalls: [],
    worstToken: null,
    holdScore: null,
    paperHands: null,
    traderType: null,
    verdict: null,
  };
}

// `trades`: output of prepareTrades. `pnl`: output of fetchWalletPnl. `currentPrices`: { address: usd }.
export function buildWrap({ wallet, year, pnl, trades, sold, currentPrices, now }) {
  if (!trades.length) return emptyWrap({ wallet, year, now });

  const tokenStats = (pnl.tokenStats ?? []).filter((s) => !s.network || s.network === 'solana');
  const symbolsByAddress = new Map(tokenStats.map((s) => [s.address, s.symbol]));

  const numbers = computeNumbers(trades);
  const pnlTotals = computePnl(pnl);
  const fifo = fifoMatch(trades);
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
    empty: false,
    attribution: ATTRIBUTION,
    numbers,
    pnl: pnlTotals,
    ladder: computeLadder(pnlTotals.realizedUsd),
    topCalls: computeTopCalls(tokenStats, fifo, now),
    worstToken,
    holdScore,
    paperHands: computePaperHands(sold, currentPrices, symbolsByAddress),
    traderType,
    verdict: computeVerdict(pnlTotals.totalUsd),
  };
}
