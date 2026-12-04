// The order of the story and each screen's colours. Screens whose data the wallet does
// not have either switch to a caveat version (inside the screen) or are left out here.
import type { ReactNode } from 'react';
import type { FullWrap, Wrap } from './types';
import { MEMES, type MemeSlot } from './memes/config';
import { BigWords, CoinOfYearScreen, FeesScreen, HabitsScreen, HoldScore, Numbers, PaperHandsScreen, Pnl, TopCalls, VerdictIsIn } from './screens/StoryScreens';
import { DuelScreen, VerdictScreen } from './screens/EndScreens';
import { EmptyWallet } from './screens/StartScreens';
import type { TransitionKind } from './lib/transitions';

export interface Screen {
  id: string;
  bg: string;
  /** light: white text on a dark background. */
  light: boolean;
  next: string;
  btn: { bg: string; fg: string };
  /** Interstitials move on by themselves once their animation ends. */
  auto?: boolean;
  /** Counts in the progress bar at the top. */
  segment?: boolean;
  /** Start-over instead of next. */
  action?: 'restart';
  node: ReactNode;
  /** Centres content vertically (interstitials). */
  center?: boolean;
  /** Giant outlined words scrolling behind the screen. */
  marquee?: string;
  /** How this screen arrives. Default: rotates circle, wipe, blinds, split. */
  transition?: TransitionKind;
}

const BTN = {
  lime: { bg: '#C6FF3D', fg: '#0B0B0F' },
  white: { bg: '#FFFFFF', fg: '#0B0B0F' },
  ink: (fg: string) => ({ bg: '#0B0B0F', fg }),
};

function memesAfter(slot: MemeSlot, w: FullWrap): Screen[] {
  return MEMES.filter((m) => {
    try {
      return m.after === slot && m.when(w);
    } catch {
      return false; // a meme whose condition throws on odd data is skipped, never fatal
    }
  }).map((m) => ({
    id: `meme-${m.id}`,
    marquee: 'MEME',
    transition: 'circle' as const,
    bg: m.bg,
    light: false,
    next: m.next,
    btn: BTN.ink(m.bg),
    segment: true,
    node: m.render(w),
  }));
}

export function buildStory(wrap: Wrap): Screen[] {
  if (wrap.empty) {
    return [{ id: 'empty', marquee: 'NOTHING TO COOK',  bg: '#0B0B0F', light: true, next: 'Try another wallet', btn: BTN.lime, action: 'restart', node: <EmptyWallet w={wrap} /> }];
  }
  const w = wrap as FullWrap;
  const up = w.verdict === 'COOK';

  const s: Screen[] = [
    { id: 'numbers', marquee: 'TRADES', transition: 'expand',  bg: '#2F5BFF', light: true, next: w.numbers.activeDays > 0 ? 'Next' : 'See the damage', btn: BTN.white, segment: true, node: <Numbers w={w} /> },
    ...memesAfter('numbers', w),
    ...(w.numbers.activeDays > 0 ? [{ id: 'habits', marquee: 'WHERE AND WHEN', transition: 'wipe' as const, bg: '#38D0FF', light: false, next: 'See the damage', btn: BTN.ink('#38D0FF'), segment: true, node: <HabitsScreen w={w} /> }] : []),
    {
      id: 'worse', marquee: up ? 'IT GETS BETTER' : 'IT GETS WORSE', transition: 'blinds' as const,  bg: '#0B0B0F', light: true, next: 'Show me', btn: { bg: up ? '#C6FF3D' : '#FF4D2E', fg: '#0B0B0F' }, auto: true, center: true,
      node: up
        ? <BigWords words={['It', 'gets']} accent="better." accentColor="#C6FF3D" sub="Next up: your profit and loss. You might like this one." />
        : <BigWords words={['It', 'gets']} accent="worse." accentColor="#FF4D2E" sub="Next up: your profit and loss. Sit down for this one." />,
    },
    { id: 'pnl', marquee: 'PROFIT AND LOSS', transition: 'circle',  bg: up ? '#3DDC97' : '#FF4D2E', light: false, next: 'Next', btn: BTN.ink(up ? '#3DDC97' : '#FFFFFF'), segment: true, node: <Pnl w={w} /> },
    ...memesAfter('pnl', w),
    { id: 'calls', marquee: 'TOP CALLS', transition: 'circle',  bg: '#C6FF3D', light: false, next: 'Next', btn: BTN.ink('#C6FF3D'), segment: true, node: <TopCalls w={w} /> },
    ...memesAfter('topCalls', w),
    { id: 'hold', marquee: 'HOLD SCORE', transition: 'wipe',  bg: '#F4F4F0', light: false, next: 'Next', btn: BTN.ink('#FFFFFF'), segment: true, node: <HoldScore w={w} /> },
    ...memesAfter('holdScore', w),
    ...(w.paperHands ? [{ id: 'paper', marquee: 'PAPER HANDS', transition: 'blinds' as const,  bg: '#FFD23F', light: false, next: w.fees || w.coinOfYear ? 'Next' : 'Get my verdict', btn: BTN.ink('#FFD23F'), segment: true, node: <PaperHandsScreen w={w} /> }] : []),
    ...memesAfter('paperHands', w),
    ...(w.fees ? [{ id: 'fees', marquee: 'THE TOLL', transition: 'wipe' as const, bg: '#FF8A3D', light: false, next: w.coinOfYear ? 'Next' : 'Get my verdict', btn: BTN.ink('#FF8A3D'), segment: true, node: <FeesScreen w={w} /> }] : []),
    ...(w.coinOfYear ? [{ id: 'coin', marquee: 'COIN OF THE YEAR', transition: 'circle' as const, bg: '#6C4BFF', light: true, next: 'Get my verdict', btn: BTN.lime, segment: true, node: <CoinOfYearScreen w={w} /> }] : []),
    { id: 'verdict-in', marquee: 'THE VERDICT', transition: 'split',  bg: '#6C4BFF', light: true, next: 'Reveal it', btn: BTN.lime, auto: true, center: true, node: <VerdictIsIn /> },
    { id: 'verdict', marquee: `${w.verdict} ${w.verdict}`, transition: 'circle',  bg: '#0B0B0F', light: true, next: 'Duel a friend', btn: { bg: 'transparent', fg: '#FFFFFF' }, segment: true, node: <VerdictScreen w={w} /> },
    { id: 'duel', marquee: 'DUEL', transition: 'wipe',  bg: '#6C4BFF', light: true, next: 'Start over', btn: BTN.white, action: 'restart', segment: true, node: <DuelScreen w={w} /> },
  ];
  return s;
}
