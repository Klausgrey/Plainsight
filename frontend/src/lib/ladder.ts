// Source: CoinGecko Research, pump.fun wallets, April 2026 (same table as the backend's LADDER).
export const LADDER = [
  { bucket: 'Made over $1,000', crowdPct: 5.4, win: true },
  { bucket: 'Made $500 to $1,000', crowdPct: 2.8, win: true },
  { bucket: 'Made $1 to $500', crowdPct: 65.1, win: true },
  { bucket: 'Lost $1 to $500', crowdPct: 25.2, win: false },
  { bucket: 'Lost $500 to $1,000', crowdPct: 0.7, win: false },
  { bucket: 'Lost over $1,000', crowdPct: 0.8, win: false },
];
