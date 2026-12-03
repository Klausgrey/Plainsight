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
import { AlsoMeMeme, CoinAtNightArt, ExpectationMeme, NobodyMeme } from './templates';

export type MemeSlot = 'numbers' | 'pnl' | 'topCalls' | 'holdScore' | 'paperHands';

export interface MemeDef {
  id: string;
  after: MemeSlot;
  bg: string;
  next: string;
  when: (w: FullWrap) => boolean;
  render: (w: FullWrap) => ReactNode;
}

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
      return (
        <AlsoMeMeme
          // What you tell people vs what the wallet says. Readable in one second, no crypto jargon.
          meLabel="ME, TO MY FRIENDS"
          me="I barely trade."
          alsoLabel="MY WALLET"
          alsoMe={`${fmtInt(w.numbers.tradeCount)} trades. ${fmtInt(w.numbers.tokensTouched)} coins. ${perDay >= 10 ? fmtInt(perDay) : perDay.toFixed(1)} a day.`}
          caption={`That's every day for ${fmtInt(days)} days. Your thumb deserves a pension.`}
        />
      );
    },
  },
  {
    id: 'night-owl',
    after: 'topCalls',
    bg: '#FFFFFF',
    next: 'Too real',
    // Only when they actually trade at night: a 2pm trader gets no 3am meme.
    when: (w) => w.numbers.favouriteHourUtc !== null && w.numbers.nightTrades >= 5,
    render: (w) => {
      const hour = w.numbers.favouriteHourUtc!;
      const isNight = hour < 5;
      return (
        <NobodyMeme
          setup={['Nobody:', 'Absolutely nobody:']}
          subject={isNight ? `You at ${fmtHour(hour)}:` : 'You at 2am:'}
          art={<CoinAtNightArt clock={isNight ? `${hour}:00 AM` : '2:00 AM'} />}
          punchline={'"ONE MORE TRADE"'}
          caption={
            <>
              {fmtInt(w.numbers.nightTrades)} trades between midnight and 5am
              {isNight ? `. Your favourite hour was ${fmtHour(hour)}` : ''}. Times are UTC.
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
    next: 'Next',
    // Needs a token that actually lost money.
    when: (w) => w.worstToken !== null && w.worstToken.lossUsd > 0,
    render: (w) => {
      const t = w.worstToken!;
      const held = fmtDays(t.daysHeld);
      return (
        <ExpectationMeme
          expected="What you expected"
          reality={<>What {tokenName(t)} did</>}
          token={t}
          stamp={t.lossPct !== null ? `-${fmtInt(t.lossPct)}%` : `-$${fmtInt(t.lossUsd)}`}
          caption={
            <>
              {tokenName(t)} cost you ${fmtInt(t.lossUsd)}
              {held ? `, and you held it for ${held}` : ''}.
            </>
          }
        />
      );
    },
  },
];
