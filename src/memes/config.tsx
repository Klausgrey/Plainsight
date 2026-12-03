// ============================================================================
//  MEMES: edit here.
//
//  Each entry is one meme screen in the story.
//    id         unique name
//    after      which story screen it follows ('numbers' | 'pnl' | 'topCalls' | 'holdScore' | 'paperHands')
//    bg, next   screen background and the Next button's label
//    when       show it only if this returns true. Use it to skip memes whose
//               data the wallet does not have (no night trades, no losing token...).
//    render     the meme itself: pick a template from ./templates and fill in the words.
//
//  To add a meme: copy an entry, change id, after, when and the words.
//  To remove one: delete it or make `when` return false.
//  To reorder: change `after`, or the order of entries that share the same `after`.
// ============================================================================
import type { ReactNode } from 'react';
import type { FullWrap } from '../types';
import { fmtHour, fmtInt, fmtDays, tokenName } from '../lib/format';
import { ChatMeme, ExpectationMeme, FortuneMeme } from './templates';

export type MemeSlot = 'numbers' | 'pnl' | 'topCalls' | 'holdScore' | 'paperHands';

export interface MemeDef {
  id: string;
  after: MemeSlot;
  bg: string;
  next: string;
  when: (w: FullWrap) => boolean;
  render: (w: FullWrap) => ReactNode;
}

// Fortunes by the hour the wallet trades most (UTC). One per part of the day.
const SLOTS: { id: string; from: number; to: number; title: string; fortune: string }[] = [
  { id: 'night', from: 0, to: 5, title: 'Night owl. Certified.', fortune: 'Old trader superstition: nothing good gets bought after midnight.' },
  { id: 'morning', from: 5, to: 12, title: 'Early bird energy.', fortune: 'There is a theory that people who trade in the morning get luckier.' },
  { id: 'afternoon', from: 12, to: 18, title: 'Lunch break trader.', fortune: 'Legend says the best calls are made on a lunch break.' },
  { id: 'evening', from: 18, to: 24, title: 'After-hours operator.', fortune: 'Ancient wisdom: the best trade after dark is the one you did not make.' },
];

function tradesPerDay(w: FullWrap) {
  const days = Math.max(1, Math.round((Date.parse(w.dataUntil) - Date.UTC(w.year, 0, 1)) / 86_400_000));
  return { days, perDay: w.numbers.tradeCount / days };
}

export const MEMES: MemeDef[] = [
  {
    id: 'trades-per-day',
    after: 'numbers',
    bg: '#FFD23F',
    next: 'Ouch',
    // The joke is overtrading, so it needs a real habit: 3+ trades a day, every day.
    when: (w) => w.numbers.tradeCount >= 100 && tradesPerDay(w).perDay >= 3,
    render: (w) => {
      const { days, perDay } = tradesPerDay(w);
      const n = w.numbers;
      return (
        <ChatMeme
          title="You barely trade. Sure."
          you="nah I barely trade tbh"
          replyFrom="YOUR WALLET"
          reply={`${fmtInt(n.tradeCount)} trades this year.`}
          stats={[
            { label: 'TRADES', value: fmtInt(n.tradeCount) },
            { label: 'COINS', value: fmtInt(n.tokensTouched) },
            { label: 'PER DAY', value: perDay >= 10 ? fmtInt(perDay) : perDay.toFixed(1) },
          ]}
          caption={`That's every day for ${fmtInt(days)} days. Your thumb deserves a pension.`}
        />
      );
    },
  },
  {
    id: 'fortune',
    after: 'topCalls',
    // The fortune depends on when they trade most, so a 7am trader and a 3am trader
    // each get their own. Framed as superstition, never as a claim about luck.
    bg: '#FFF1D6',
    next: 'Noted',
    when: (w) => w.numbers.favouriteHourUtc !== null && w.numbers.tradeCount >= 20,
    render: (w) => {
      const n = w.numbers;
      const hour = n.favouriteHourUtc!;
      const at = fmtHour(hour);
      const slot = SLOTS.find((s) => hour >= s.from && hour < s.to)!;
      return (
        <FortuneMeme
          title={slot.title}
          fortune={slot.fortune}
          lucky={[hour, n.tokensTouched, n.tradeCount].filter((x) => x > 0)}
          caption={
            <>
              Your busiest hour was {at} UTC
              {n.nightTrades > 0 && slot.id !== 'night' ? `, and ${fmtInt(n.nightTrades)} trades still happened between midnight and 5am` : ''}.
              Lucky numbers: that hour, coins touched, total trades.
            </>
          }
        />
      );
    },
  },
  {
    id: 'expectation-reality',
    after: 'holdScore',
    bg: '#FFFFFF',
    next: 'Painful',
    // Needs a token that actually lost money.
    when: (w) => w.worstToken !== null && w.worstToken.lossUsd > 0,
    render: (w) => {
      const t = w.worstToken!;
      const held = fmtDays(t.daysHeld);
      return (
        <ExpectationMeme
          title={<>{tokenName(t)} was supposed to moon.</>}
          token={t}
          stamp={t.lossPct !== null ? `-${fmtInt(t.lossPct)}%` : `-$${fmtInt(t.lossUsd)}`}
          stats={[
            { label: 'YOU LOST', value: `$${fmtInt(t.lossUsd)}` },
            ...(held ? [{ label: 'HELD FOR', value: held }] : []),
          ]}
        />
      );
    },
  },
];
