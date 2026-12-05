// Shape of GET /api/wrap/:address, as built by cook-or-cope-backend/src/services/wrapStats.js.

export type Verdict = 'COOK' | 'COPE';

export type TraderType =
  | 'Exit Liquidity Enjoyer'
  | 'Degen Speedrunner'
  | 'Certified Chef'
  | 'Bag Holder Supreme'
  | 'Vibes Trader';

export interface WrapNumbers {
  tradeCount: number;
  buyCount: number;
  sellCount: number;
  tokensTouched: number;
  volumeUsd: number;
  monthly: number[]; // 12 entries, Jan..Dec
  busiestMonth: string | null; // "Mar"
  favouriteHourUtc: number | null; // 0..23
  nightTrades: number; // 00:00 to 04:59 UTC
  activeDays: number; // days with at least one trade
  biggestDay: { date: string; trades: number; volumeUsd: number } | null; // date: 'YYYY-MM-DD' (UTC)
  longestStreak: { days: number; from: string; to: string } | null;
  exchanges: Exchange[]; // top five by trades
}

export interface Exchange {
  name: string; // "Pump.fun", "Raydium"
  trades: number;
  volumeUsd: number;
}

export interface WinRecord {
  wins: number;
  sold: number;
  pct: number;
}

export interface TopCall {
  symbol: string | null;
  address: string;
  gainPct: number;
  profitUsd: number;
  daysHeld: number | null;
}

export interface WorstToken {
  symbol: string | null;
  address: string;
  lossPct: number | null; // positive magnitude
  lossUsd: number; // positive magnitude
  daysHeld: number | null;
  firstBuyAt: string | null;
}

export interface MostTraded {
  symbol: string | null;
  address: string;
  volumeUsd: number;
  tradeCount: number;
  pnlUsd: number | null; // null when the token was bought before 2026 (cost unknown)
}

/** Why a hold score is (or is not) there. Only "ok" comes with a score. */
export type HoldStatus = 'ok' | 'no_sells' | 'only_winners' | 'only_losers';

export interface PaperHands {
  symbol: string | null;
  address: string;
  boughtAt: number | null; // average 2026 buy price, USD (null: bought before 2026)
  soldAt: number; // average sell price, USD
  nowAt: number | null; // CoinGecko's price today, USD
  multiple: number; // current price / sell price
  leftOnTableUsd: number;
}

/** Network fees, read from the Solana blockchain for a sample of the wallet's transactions. */
export interface Fees {
  transactions: number;
  sampled: number;
  estimated: boolean;
  totalSol: number;
  totalUsd: number | null;
  avgFeeSol: number;
}

/** Solana's coin of the year: the 2026 meme coin with the biggest first-day-to-peak rise. */
export interface CoinOfYear {
  name: string;
  symbol: string | null;
  image: string | null;
  address: string | null;
  launchedAt: string;
  peakAt: string | null;
  peakMultiple: number;
  nowMultiple: number | null; // null when the API did not send it
  yourTrades: number | null; // null when we could not tell
}

export interface Wrap {
  wallet: string;
  year: number;
  generatedAt: string;
  cached: boolean;
  dataUntil: string;
  empty: boolean;
  attribution: string;
  numbers: WrapNumbers | null;
  pnl: { realizedUsd: number; unrealizedUsd: number; totalUsd: number } | null;
  ladder: { bucket: string; crowdPct: number | null } | null;
  topCalls: TopCall[];
  mostTraded: MostTraded | null;
  worstToken: WorstToken | null;
  holdScore: { score: number | null; status: HoldStatus; avgWinnerHoldDays: number | null; avgLoserHoldDays: number | null } | null;
  paperHands: PaperHands | null;
  traderType: TraderType | null;
  verdict: Verdict | null;
  fees: Fees | null;
  coinOfYear: CoinOfYear | null;
  winRecord: WinRecord | null;
}

/** A wrap with every section present (empty: false). */
export type FullWrap = Wrap & {
  empty: false;
  numbers: WrapNumbers;
  pnl: NonNullable<Wrap['pnl']>;
  ladder: NonNullable<Wrap['ladder']>;
  holdScore: NonNullable<Wrap['holdScore']>;
  traderType: TraderType;
  verdict: Verdict;
};
