import { seedLogos } from '../tokens/logos';
// Turns whatever the API sent into a Wrap the screens can trust. Every field is checked:
// a missing or malformed section becomes null (or []), never a crash further down.
// The screens then decide, section by section, whether to show it, explain why it is
// missing, or skip it.
import type { CoinOfYear, Fees, WinRecord, HoldStatus, MostTraded, PaperHands, TopCall, TraderType, Verdict, WorstToken, Wrap, WrapNumbers } from '../types';

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const n = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const n0 = (v: unknown) => n(v) ?? 0;
const s = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

const TRADER_TYPES: TraderType[] = ['Exit Liquidity Enjoyer', 'Degen Speedrunner', 'Certified Chef', 'Bag Holder Supreme', 'Vibes Trader'];

function numbers(v: unknown): WrapNumbers | null {
  if (!isObj(v)) return null;
  const monthly = Array.isArray(v.monthly) && v.monthly.length === 12 ? v.monthly.map(n0) : new Array(12).fill(0);
  const hour = n(v.favouriteHourUtc);
  return {
    tradeCount: n0(v.tradeCount),
    buyCount: n0(v.buyCount),
    sellCount: n0(v.sellCount),
    tokensTouched: n0(v.tokensTouched),
    volumeUsd: n0(v.volumeUsd),
    monthly,
    busiestMonth: s(v.busiestMonth),
    favouriteHourUtc: hour !== null && hour >= 0 && hour <= 23 ? Math.floor(hour) : null,
    nightTrades: n0(v.nightTrades),
    activeDays: n0(v.activeDays),
    biggestDay: isObj(v.biggestDay) && s(v.biggestDay.date) ? { date: s(v.biggestDay.date)!, trades: n0(v.biggestDay.trades), volumeUsd: n0(v.biggestDay.volumeUsd) } : null,
    longestStreak:
      isObj(v.longestStreak) && n(v.longestStreak.days) && s(v.longestStreak.from) && s(v.longestStreak.to)
        ? { days: n0(v.longestStreak.days), from: s(v.longestStreak.from)!, to: s(v.longestStreak.to)! }
        : null,
    exchanges: Array.isArray(v.exchanges)
      ? v.exchanges.filter(isObj).filter((e) => s(e.name)).map((e) => ({ name: s(e.name)!, trades: n0(e.trades), volumeUsd: n0(e.volumeUsd) })).slice(0, 5)
      : [],
  };
}

function winRecord(v: unknown): WinRecord | null {
  if (!isObj(v) || !n(v.sold)) return null;
  return { wins: n0(v.wins), sold: n0(v.sold), pct: n0(v.pct) };
}

function topCall(v: unknown): TopCall | null {
  if (!isObj(v) || !s(v.address) || n(v.gainPct) === null) return null;
  return { symbol: s(v.symbol), address: s(v.address)!, gainPct: n(v.gainPct)!, profitUsd: n0(v.profitUsd), daysHeld: n(v.daysHeld) };
}

function worst(v: unknown): WorstToken | null {
  if (!isObj(v) || !s(v.address)) return null;
  return {
    symbol: s(v.symbol),
    address: s(v.address)!,
    lossPct: n(v.lossPct),
    lossUsd: Math.abs(n0(v.lossUsd)),
    daysHeld: n(v.daysHeld),
    firstBuyAt: s(v.firstBuyAt),
  };
}

function most(v: unknown): MostTraded | null {
  if (!isObj(v) || !s(v.address)) return null;
  return { symbol: s(v.symbol), address: s(v.address)!, volumeUsd: n0(v.volumeUsd), tradeCount: n0(v.tradeCount), pnlUsd: n(v.pnlUsd) };
}

const HOLD_STATUSES: HoldStatus[] = ['ok', 'no_sells', 'only_winners', 'only_losers'];

function paper(v: unknown): PaperHands | null {
  if (!isObj(v) || !s(v.address)) return null;
  const multiple = n(v.multiple);
  if (multiple === null || multiple <= 1) return null;
  const soldAt = n(v.soldAt);
  // No sell price, no story: the chart is drawn on a log scale and log(0) breaks it.
  if (soldAt === null || soldAt <= 0) return null;
  const bought = n(v.boughtAt);
  const now = n(v.nowAt);
  return {
    symbol: s(v.symbol),
    address: s(v.address)!,
    boughtAt: bought !== null && bought > 0 ? bought : null,
    soldAt,
    // Older saved wraps have no nowAt: it follows from the multiple.
    nowAt: now !== null && now > 0 ? now : soldAt * multiple,
    multiple,
    leftOnTableUsd: n0(v.leftOnTableUsd),
  };
}

function fees(v: unknown): Fees | null {
  if (!isObj(v)) return null;
  const tx = n(v.transactions);
  const sol = n(v.totalSol);
  if (!tx || tx < 1 || sol === null || sol <= 0) return null;
  return {
    transactions: Math.round(tx),
    sampled: Math.round(n0(v.sampled)),
    estimated: v.estimated !== false,
    totalSol: sol,
    totalUsd: n(v.totalUsd),
    avgFeeSol: n0(v.avgFeeSol) || sol / tx,
  };
}

function coinOfYear(v: unknown): CoinOfYear | null {
  if (!isObj(v)) return null;
  const peak = n(v.peakMultiple);
  const name = s(v.name);
  const launchedAt = s(v.launchedAt);
  if (!name || !launchedAt || peak === null || peak <= 1) return null;
  const yt = n(v.yourTrades);
  return {
    name,
    symbol: s(v.symbol),
    image: s(v.image),
    address: s(v.address),
    launchedAt,
    peakAt: s(v.peakAt),
    peakMultiple: peak,
    // Missing stays null ("n/a" on screen), never 0, which would read as "-100%".
    nowMultiple: n(v.nowMultiple),
    yourTrades: yt === null ? null : Math.max(0, Math.round(yt)),
  };
}

export function normalizeWrap(raw: unknown, wallet: string): Wrap {
  const r = isObj(raw) ? raw : {};
  const nums = numbers(r.numbers);
  const pnl = isObj(r.pnl) && n(r.pnl.totalUsd) !== null
    ? { realizedUsd: n0(r.pnl.realizedUsd), unrealizedUsd: n0(r.pnl.unrealizedUsd), totalUsd: n0(r.pnl.totalUsd) }
    : null;
  // Always an object for a non-empty wrap: a null score is normal (never sold, or only
  // winners / only losers), and the screen explains it from `status`.
  const rawHs = isObj(r.holdScore) ? r.holdScore : {};
  const rawScore = n(rawHs.score);
  const score = rawScore === null ? null : Math.max(0, Math.min(100, Math.round(rawScore)));
  const status: HoldStatus = HOLD_STATUSES.includes(rawHs.status as HoldStatus) ? (rawHs.status as HoldStatus) : 'ok';
  const hs = {
    score: status === 'ok' ? score : null,
    status,
    avgWinnerHoldDays: n(rawHs.avgWinnerHoldDays),
    avgLoserHoldDays: n(rawHs.avgLoserHoldDays),
  };
  const verdict: Verdict | null = r.verdict === 'COOK' || r.verdict === 'COPE' ? r.verdict : pnl ? (pnl.totalUsd > 0 ? 'COOK' : 'COPE') : null;
  const traderType = TRADER_TYPES.includes(r.traderType as TraderType) ? (r.traderType as TraderType) : null;

  // No trades means empty, whatever the flag says. A wrap claiming trades but with no
  // numbers at all is treated as empty too: there is nothing honest to show.
  const empty = r.empty === true || !nums || nums.tradeCount === 0;

  if (isObj(r.logos)) seedLogos(r.logos as Record<string, string>);
  return {
    wallet: s(r.wallet) ?? wallet,
    year: n(r.year) ?? 2026,
    generatedAt: s(r.generatedAt) ?? new Date().toISOString(),
    cached: r.cached === true,
    dataUntil: s(r.dataUntil) ?? new Date().toISOString(),
    empty,
    attribution: s(r.attribution) ?? 'Data by CoinGecko API',
    numbers: nums,
    pnl,
    ladder: isObj(r.ladder) && s(r.ladder.bucket) ? { bucket: s(r.ladder.bucket)!, crowdPct: n(r.ladder.crowdPct) } : null,
    topCalls: Array.isArray(r.topCalls) ? r.topCalls.map(topCall).filter((c): c is TopCall => c !== null).slice(0, 5) : [],
    mostTraded: most(r.mostTraded),
    worstToken: worst(r.worstToken),
    holdScore: empty ? null : hs,
    paperHands: paper(r.paperHands),
    traderType,
    verdict,
    fees: empty ? null : fees(r.fees),
    coinOfYear: empty ? null : coinOfYear(r.coinOfYear),
    winRecord: empty ? null : winRecord(r.winRecord),
  };
}

/**
 * Pulls a Solana address out of what people paste: a bare address, a Solscan /
 * Solana Explorer / Birdeye link, or an address with spaces or quotes around it.
 */
export function extractAddress(input: string): string {
  const trimmed = input.trim().replace(/^['"]|['"]$/g, '');
  // Whole base58 runs only: a longer run (a private key, a transaction) is never cut down
  // to 44 characters that would pass as an address. It then fails validation and is not sent.
  const matches = trimmed.match(/(?<![1-9A-HJ-NP-Za-km-z])[1-9A-HJ-NP-Za-km-z]{32,44}(?![1-9A-HJ-NP-Za-km-z])/g);
  if (!matches) return trimmed;
  // In a URL the account is normally the last long base58 run (after /account/ or /address/).
  return matches[matches.length - 1];
}

/**
 * A base58 run of 64 to 90 characters on its own is the shape of a Solana private key
 * (Phantom exports 87 or 88). Checked before anything is sent or put in the URL.
 * Transaction links (/tx/) have the same shape and are left to the normal error.
 */
export function looksLikePrivateKey(input: string): boolean {
  if (/\/tx\//i.test(input)) return false;
  return /(?<![1-9A-HJ-NP-Za-km-z])[1-9A-HJ-NP-Za-km-z]{64,90}(?![1-9A-HJ-NP-Za-km-z])/.test(input);
}

export const PRIVATE_KEY_WARNING = 'That looks like a private key. Never paste it anywhere. Paste your wallet address instead.';
