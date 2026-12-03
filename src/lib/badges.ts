// Bragging rights for the share card. Every claim here comes straight from the wrap:
// nothing is invented, so a badge is only shown when the data earns it.
import type { FullWrap, TraderType } from '../types';
import { LADDER } from './ladder';
import { fmtInt, tokenName } from './format';

export interface Badge {
  id: string;
  label: string;
  detail: string;
}

/** One line under the trader type, in the app's voice. */
export const TAGLINES: Record<TraderType, string> = {
  'Exit Liquidity Enjoyer': 'Someone had to buy the top. You volunteered.',
  'Degen Speedrunner': 'Any% run. No pauses, no regrets.',
  'Certified Chef': 'Cooked, plated, served. Michelin who?',
  'Bag Holder Supreme': 'Holds through anything. Absolutely anything.',
  'Vibes Trader': 'Charts are a suggestion. Vibes are the strategy.',
};

/**
 * Where the wallet sits among pump.fun wallets (CoinGecko Research, April 2026).
 * Winners get a real percentile: the share of wallets that made at least as much.
 * Losers get rarity, but only when it is actually rare.
 */
export function rarity(w: FullWrap): string | null {
  const i = LADDER.findIndex((l) => l.bucket === w.ladder.bucket);
  if (i < 0) return null;
  const row = LADDER[i];
  if (row.win) {
    const top = LADDER.slice(0, i + 1).reduce((sum, l) => sum + l.crowdPct, 0);
    return top <= 50 ? `TOP ${round1(top)}% OF WALLETS` : null;
  }
  return row.crowdPct < 10 ? `1 IN ${fmtInt(Math.round(100 / row.crowdPct))} WALLETS` : null;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Up to three badges, best first. */
export function badges(w: FullWrap): Badge[] {
  const n = w.numbers;
  const best = w.topCalls[0];
  const days = Math.max(1, Math.round((Date.parse(w.dataUntil) - Date.UTC(w.year, 0, 1)) / 86_400_000));
  const all: (Badge | null)[] = [
    best && best.gainPct >= 1000 ? { id: '10x', label: '10x CLUB', detail: `${tokenName(best)} did ${fmtInt(best.gainPct / 100 + 1)}x` } : null,
    best && best.gainPct >= 300 && best.gainPct < 1000 ? { id: 'moon', label: 'MOONSHOT', detail: `A ${(best.gainPct / 100 + 1).toFixed(1)}x call` } : null,
    w.holdScore.score !== null && w.holdScore.score >= 70 ? { id: 'diamond', label: 'DIAMOND HANDS', detail: `Hold score ${w.holdScore.score}` } : null,
    !w.paperHands && n.sellCount >= 10 ? { id: 'exits', label: 'CLEAN EXITS', detail: 'Nothing ran after you sold' } : null,
    w.topCalls.length >= 5 ? { id: 'hits', label: 'HIT MAKER', detail: '5 winning calls' } : null,
    n.tradeCount >= 1000 ? { id: 'speed', label: 'SPEEDRUNNER', detail: `${fmtInt(n.tradeCount / days)} trades a day` } : null,
    n.volumeUsd >= 100_000 ? { id: 'whale', label: 'VOLUME MERCHANT', detail: '$100K+ traded' } : null,
    n.tokensTouched >= 50 ? { id: 'collector', label: 'COIN COLLECTOR', detail: `${fmtInt(n.tokensTouched)} coins touched` } : null,
    n.nightTrades >= 50 ? { id: 'night', label: 'NIGHT SHIFT', detail: `${fmtInt(n.nightTrades)} trades after midnight` } : null,
    w.verdict === 'COPE' && (n.monthly[11] ?? 0) > 0 ? { id: 'survivor', label: 'STILL STANDING', detail: 'Down, still trading in December' } : null,
    w.mostTraded ? { id: 'main', label: 'MAIN CHARACTER', detail: tokenName(w.mostTraded) } : null,
  ];
  return all.filter((b): b is Badge => b !== null).slice(0, 3);
}
