// Sample wraps with the backend's exact shape, built from the numbers in the
// "Cook or Cope Screens" design. Open the app with ?w=demo to see the whole flow
// without hitting the backend (handy for tuning memes and copy).
import type { FullWrap } from '../types';

const MINTS = {
  BONK: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
  WIF: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
  JUP: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
  POPCAT: '7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr',
  MEW: 'MEW1gQWJ3nEXg2qgERiKu7FAFj79PHvQVREQUzScPP5',
  PYTH: 'HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3',
  BOME: 'ukHH6c7mMyiWCf1b9pnWe25TSpkDDt3H5pQZgZ74J82',
};

export const DEMO_WRAP: FullWrap = {
  wallet: 'demo',
  year: 2026,
  generatedAt: '2026-12-03T12:00:00.000Z',
  cached: true,
  dataUntil: '2026-12-02T12:00:00.000Z',
  empty: false,
  attribution: 'Data by CoinGecko API',
  numbers: {
    tradeCount: 1602,
    buyCount: 904,
    sellCount: 698,
    tokensTouched: 63,
    volumeUsd: 48920.4,
    monthly: [96, 152, 212, 176, 151, 121, 98, 134, 110, 123, 151, 78],
    busiestMonth: 'Mar',
    favouriteHourUtc: 3,
    nightTrades: 212,
    activeDays: 281,
    biggestDay: { date: '2026-03-14', trades: 41, volumeUsd: 4210 },
    longestStreak: { days: 23, from: '2026-03-02', to: '2026-03-24' },
    exchanges: [
      { name: 'Pump.fun', trades: 912, volumeUsd: 21400 },
      { name: 'PumpSwap', trades: 388, volumeUsd: 13100 },
      { name: 'Raydium', trades: 201, volumeUsd: 9800 },
      { name: 'Meteora', trades: 74, volumeUsd: 3600 },
      { name: 'Orca', trades: 27, volumeUsd: 1020 },
    ],
  },
  pnl: { realizedUsd: -3790.12, unrealizedUsd: -422.57, totalUsd: -4212.69 },
  ladder: { bucket: 'Lost over $1,000', crowdPct: 0.8 },
  topCalls: [
    { symbol: 'WIF', address: MINTS.WIF, gainPct: 214, profitUsd: 1880, daysHeld: 9 },
    { symbol: 'JUP', address: MINTS.JUP, gainPct: 96, profitUsd: 640, daysHeld: 21 },
    { symbol: 'BONK', address: MINTS.BONK, gainPct: 71, profitUsd: 410, daysHeld: 4.2 },
    { symbol: 'MEW', address: MINTS.MEW, gainPct: 48, profitUsd: 220, daysHeld: 0.4 },
    { symbol: 'PYTH', address: MINTS.PYTH, gainPct: 22, profitUsd: 95, daysHeld: 12 },
  ],
  worstToken: {
    symbol: 'POPCAT',
    address: MINTS.POPCAT,
    lossPct: 81,
    lossUsd: 2310,
    daysHeld: 47,
    firstBuyAt: '2026-05-14T03:07:00.000Z',
  },
  mostTraded: { symbol: 'POPCAT', address: MINTS.POPCAT, volumeUsd: 9840, tradeCount: 61, pnlUsd: -2310 },
  holdScore: { score: 31, status: 'ok', avgWinnerHoldDays: 2.1, avgLoserHoldDays: 19 },
  paperHands: { symbol: 'BONK', address: MINTS.BONK, boughtAt: 0.0000048, soldAt: 0.0000071, nowAt: 0.0000291, multiple: 4.1, leftOnTableUsd: 1265 },
  traderType: 'Exit Liquidity Enjoyer',
  verdict: 'COPE',
  winRecord: { wins: 19, sold: 52, pct: 37 },
  fees: { transactions: 1540, sampled: 40, estimated: true, totalSol: 1.93, totalUsd: 289.4, avgFeeSol: 0.00125 },
  coinOfYear: { name: 'The Black Bull', symbol: 'ANSEM', image: null, address: '9cRCn9rGT8V2imeM2BaKs13yhMEais3ruM3rPvTGpump', launchedAt: '2026-06-21T00:00:00.000Z', peakAt: '2026-07-06T22:05:30.000Z', peakMultiple: 674.3, nowMultiple: 26.4, yourTrades: 0 },
};

export const DEMO_FRIEND_WRAP: FullWrap = {
  ...DEMO_WRAP,
  wallet: 'demo-friend',
  numbers: { ...DEMO_WRAP.numbers, tradeCount: 640, tokensTouched: 31, volumeUsd: 21400, favouriteHourUtc: 14, nightTrades: 12, activeDays: 140 },
  pnl: { realizedUsd: -1180, unrealizedUsd: 210, totalUsd: -970 },
  ladder: { bucket: 'Lost $500 to $1,000', crowdPct: 0.7 },
  topCalls: [{ symbol: 'BOME', address: MINTS.BOME, gainPct: 380, profitUsd: 940, daysHeld: 3 }],
  holdScore: { score: 12, status: 'ok', avgWinnerHoldDays: 0.8, avgLoserHoldDays: 33 },
  paperHands: null,
  traderType: 'Bag Holder Supreme',
};

// A wallet with a handful of trades: no wins, no losses big enough to rank, no sells to
// score. Open ?w=demo-thin to check every screen's fallback. ?w=demo-empty shows the
// no-trades screen.
export const DEMO_THIN_WRAP: FullWrap = {
  ...DEMO_WRAP,
  wallet: 'demo-thin',
  numbers: {
    tradeCount: 3, buyCount: 3, sellCount: 0, tokensTouched: 2, volumeUsd: 42.5,
    monthly: [0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 1, 0], busiestMonth: 'Oct', favouriteHourUtc: 14, nightTrades: 0,
    activeDays: 2, biggestDay: { date: '2026-10-09', trades: 2, volumeUsd: 61 }, longestStreak: { days: 1, from: '2026-10-09', to: '2026-10-09' }, exchanges: [{ name: 'Pump.fun', trades: 3, volumeUsd: 74 }],
  },
  pnl: { realizedUsd: 0, unrealizedUsd: -3.4, totalUsd: -3.4 },
  ladder: { bucket: 'flat', crowdPct: null },
  topCalls: [],
  mostTraded: { symbol: 'BONK', address: MINTS.BONK, volumeUsd: 31.2, tradeCount: 2, pnlUsd: -2.1 },
  worstToken: null,
  holdScore: { score: null, status: 'no_sells', avgWinnerHoldDays: null, avgLoserHoldDays: null },
  paperHands: null,
  traderType: 'Vibes Trader',
  verdict: 'COPE',
  winRecord: null,
  fees: null,
  coinOfYear: null,
};

// A wallet that cooked: in profit, winners held long, losers cut fast, nothing sold too
// early. Open ?w=demo-cook to see the COOK side of every screen.
export const DEMO_COOK_WRAP: FullWrap = {
  ...DEMO_WRAP,
  wallet: 'demo-cook',
  numbers: {
    tradeCount: 412, buyCount: 230, sellCount: 182, tokensTouched: 24, volumeUsd: 86300,
    monthly: [58, 49, 31, 22, 40, 27, 19, 33, 36, 41, 30, 26], busiestMonth: 'Jan', favouriteHourUtc: 7, nightTrades: 2,
    activeDays: 164, biggestDay: { date: '2026-01-19', trades: 12, volumeUsd: 3820 }, longestStreak: { days: 9, from: '2026-01-12', to: '2026-01-20' },
    exchanges: [{ name: 'Raydium', trades: 190, volumeUsd: 14200 }, { name: 'Jupiter', trades: 121, volumeUsd: 9400 }, { name: 'Orca', trades: 61, volumeUsd: 4100 }, { name: 'Pump.fun', trades: 40, volumeUsd: 900 }],
  },
  pnl: { realizedUsd: 9840.5, unrealizedUsd: 2310.2, totalUsd: 12150.7 },
  ladder: { bucket: 'Made over $1,000', crowdPct: 5.4 },
  topCalls: [
    { symbol: 'BONK', address: MINTS.BONK, gainPct: 640, profitUsd: 5200, daysHeld: 23 },
    { symbol: 'WIF', address: MINTS.WIF, gainPct: 380, profitUsd: 3100, daysHeld: 41 },
    { symbol: 'JUP', address: MINTS.JUP, gainPct: 120, profitUsd: 1400, daysHeld: 60 },
    { symbol: 'POPCAT', address: MINTS.POPCAT, gainPct: 66, profitUsd: 520, daysHeld: 18 },
  ],
  mostTraded: { symbol: 'WIF', address: MINTS.WIF, volumeUsd: 22400, tradeCount: 38, pnlUsd: 3100 },
  worstToken: { symbol: 'MEW', address: MINTS.MEW, lossPct: 34, lossUsd: 410, daysHeld: 3, firstBuyAt: '2026-08-02T15:20:00.000Z' },
  holdScore: { score: 82, status: 'ok', avgWinnerHoldDays: 31, avgLoserHoldDays: 4 },
  paperHands: null,
  traderType: 'Certified Chef',
  verdict: 'COOK',
  winRecord: { wins: 24, sold: 33, pct: 73 },
  fees: { transactions: 412, sampled: 40, estimated: true, totalSol: 0.0412, totalUsd: 6.2, avgFeeSol: 0.0001 },
  coinOfYear: { name: 'The Black Bull', symbol: 'ANSEM', image: null, address: '9cRCn9rGT8V2imeM2BaKs13yhMEais3ruM3rPvTGpump', launchedAt: '2026-06-21T00:00:00.000Z', peakAt: '2026-07-06T22:05:30.000Z', peakMultiple: 674.3, nowMultiple: 26.4, yourTrades: 7 },
};
