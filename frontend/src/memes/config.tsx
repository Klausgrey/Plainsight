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
import { fmtHour } from '../lib/format';
import { FortuneMeme } from './templates';

export type MemeSlot = 'numbers' | 'pnl' | 'topCalls' | 'holdScore' | 'paperHands';

export interface MemeDef {
  id: string;
  after: MemeSlot;
  bg: string;
  next: string;
  when: (w: FullWrap) => boolean;
  render: (w: FullWrap) => ReactNode;
}

// Fortunes by the hour the wallet trades most (viewer's local time). One per part of the day.
const SLOTS: { id: string; from: number; to: number; title: string; fortune: string }[] = [
  { id: 'night', from: 0, to: 5, title: 'Night owl. Certified.', fortune: 'Old trader superstition: nothing good gets bought after midnight.' },
  { id: 'morning', from: 5, to: 12, title: 'Early bird energy.', fortune: 'There is a theory that people who trade in the morning get luckier.' },
  { id: 'afternoon', from: 12, to: 18, title: 'Lunch break trader.', fortune: 'Legend says the best calls are made on a lunch break.' },
  { id: 'evening', from: 18, to: 24, title: 'After-hours operator.', fortune: 'Ancient wisdom: the best trade after dark is the one you did not make.' },
];

// The wallet's busiest hour comes in UTC; show it in the viewer's own time zone.
function localHour(utcHour: number) {
  const offsetHours = Math.round(-new Date().getTimezoneOffset() / 60);
  return (((utcHour + offsetHours) % 24) + 24) % 24;
}

// One meme only: the fortune. The others repeated numbers from the slides around them.
export const MEMES: MemeDef[] = [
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
      const hour = localHour(n.favouriteHourUtc!);
      const slot = SLOTS.find((s) => hour >= s.from && hour < s.to)!;
      return (
        <FortuneMeme
          title={slot.title}
          fortune={slot.fortune}
          lucky={[hour, n.tokensTouched, n.tradeCount].filter((x) => x > 0)}
          caption={<>Your busiest hour was {fmtHour(hour)}, your time. Lucky numbers: that hour, coins touched, total trades.</>}
        />
      );
    },
  },
];
