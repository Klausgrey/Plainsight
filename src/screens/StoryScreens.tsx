// The story screens from the V3 design, filled from the wrap. Every screen copes with
// missing data: it shows a plain caveat instead of a number it does not have.
import type { ReactNode } from 'react';
import type { FullWrap } from '../types';
import TokenLogo from '../tokens/TokenLogo';
import { fmtDays, fmtInt, fmtPct, fmtUsd, fmtUsdCompact, MONTHS_LONG, tokenName } from '../lib/format';

// Source: CoinGecko Research, pump.fun wallets, April 2026 (same table as the backend's LADDER).
export const LADDER = [
  { bucket: 'Made over $1,000', crowdPct: 5.4, win: true },
  { bucket: 'Made $500 to $1,000', crowdPct: 2.8, win: true },
  { bucket: 'Made $1 to $500', crowdPct: 65.1, win: true },
  { bucket: 'Lost $1 to $500', crowdPct: 25.2, win: false },
  { bucket: 'Lost $500 to $1,000', crowdPct: 0.7, win: false },
  { bucket: 'Lost over $1,000', crowdPct: 0.8, win: false },
];

const SMALL_SAMPLE = 10;

/** A dashed note for "we can't tell you this, and here is why". */
export function Caveat({ children, tone = 'dark' }: { children: ReactNode; tone?: 'dark' | 'light' }) {
  return (
    <div data-fx="up" className="caveat" style={{ borderColor: tone === 'light' ? 'rgba(255,255,255,.5)' : 'rgba(11,11,15,.45)' }}>
      <span aria-hidden="true" className="caveat-icon">i</span>
      <p style={{ margin: 0 }}>{children}</p>
    </div>
  );
}

function Bubble({ children, bg = '#0B0B0F', fg = '#C6FF3D', tilt = -2, size = 17 }: { children: ReactNode; bg?: string; fg?: string; tilt?: number; size?: number }) {
  return (
    <div data-fx="pop" data-at=">" style={{ alignSelf: 'flex-start', background: bg, color: fg, borderRadius: 18, padding: '14px 18px', transform: `rotate(${tilt}deg)` }}>
      <p className="display" style={{ margin: 0, fontSize: size, lineHeight: 1.3 }}>{children}</p>
    </div>
  );
}

// ---------- interstitials ----------

export function BuckleUp() {
  return (
    <>
      <p data-fx="sweep" className="kicker">YOUR 2026 RESULTS ARE READY</p>
      <div data-fx="popkids" className="display" style={{ display: 'flex', flexDirection: 'column', fontSize: 64, lineHeight: 0.95 }}>
        <span>BUCKLE</span>
        <span style={{ color: '#FFFFFF' }}>UP.</span>
      </div>
      <p data-fx="up" className="body">It's a bumpy one. Arms inside the vehicle.</p>
      <div data-fx="left" style={{ position: 'absolute', left: -60, right: -60, top: '66%', height: 46, background: '#0B0B0F', transform: 'rotate(-14deg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ width: 70, height: 30, border: '5px solid #C6FF3D', borderRadius: 8 }} />
      </div>
      <div data-fx="stamp" className="display" style={{ position: 'absolute', left: '50%', top: '76%', marginLeft: -70, width: 140, textAlign: 'center', background: '#C6FF3D', color: '#0B0B0F', border: '4px solid #0B0B0F', borderRadius: 12, padding: '6px 0', fontSize: 24, transform: 'rotate(-6deg)' }}>CLICK.</div>
    </>
  );
}

export function BigWords({ words, accent, accentColor, sub }: { words: string[]; accent: string; accentColor: string; sub: string }) {
  return (
    <>
      <div data-fx="chars" className="display" style={{ display: 'flex', flexWrap: 'wrap', gap: '0 16px', fontSize: 54, lineHeight: 1.05 }}>
        {words.map((w) => <span key={w}>{w}</span>)}
        <span style={{ color: accentColor }}>{accent}</span>
      </div>
      <p data-fx="up" data-at="+=0.2" className="body" style={{ opacity: 0.75 }}>{sub}</p>
    </>
  );
}

export function OneGoodThing({ count }: { count: number }) {
  return (
    <>
      <p data-fx="slam" className="display" style={{ margin: 0, alignSelf: 'flex-start', fontSize: 64, lineHeight: 1, color: '#C6FF3D' }}>Okay.</p>
      <div data-fx="upkids" className="display" style={{ display: 'flex', flexWrap: 'wrap', gap: '0 14px', fontSize: 40, lineHeight: 1.1 }}>
        <span>{count === 1 ? 'One' : 'Some'}</span><span>good</span><span>{count === 1 ? 'thing.' : 'things.'}</span>
      </div>
      <p data-fx="up" className="body">
        We dug through every trade and found {count === 1 ? 'one win' : `${count} wins`}.
      </p>
    </>
  );
}

export function VerdictIsIn() {
  return (
    <>
      <p data-fx="sweep" className="kicker">ALMOST DONE</p>
      <div data-fx="chars" className="display" style={{ display: 'flex', flexDirection: 'column', fontSize: 46, lineHeight: 1.05 }}>
        <span>The</span><span>verdict</span><span style={{ color: '#C6FF3D' }}>is in.</span>
      </div>
      <div data-loop="dots" aria-hidden="true" style={{ display: 'flex', gap: 10 }}>
        {[0, 1, 2].map((i) => <span key={i} style={{ width: 14, height: 14, borderRadius: '50%', background: '#FFFFFF' }} />)}
      </div>
      <p data-fx="up" className="body">Cook or cope. No appeals.</p>
    </>
  );
}

// ---------- numbers ----------

export function Numbers({ w }: { w: FullWrap }) {
  const n = w.numbers;
  const max = Math.max(...n.monthly);
  const busiest = n.busiestMonth ? MONTHS_LONG[n.busiestMonth] ?? n.busiestMonth : null;
  const busiestCount = n.busiestMonth ? n.monthly[Object.keys(MONTHS_LONG).indexOf(n.busiestMonth)] : null;
  const tiles = [
    { k: 'BUYS', v: fmtInt(n.buyCount), d: 'times you aped in' },
    { k: 'SELLS', v: fmtInt(n.sellCount), d: n.sellCount ? 'times you got out' : 'never let go' },
    { k: 'TOKENS TOUCHED', v: fmtInt(n.tokensTouched), d: 'different coins' },
    { k: 'VOLUME', v: fmtUsdCompact(n.volumeUsd), d: 'total bought + sold' },
  ];
  return (
    <>
      <p data-fx="sweep" className="kicker">YOUR WALLET IN NUMBERS</p>
      <div data-fx="up" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span data-fx="count" data-to={n.tradeCount} data-dur="1.6" className="display" style={{ fontSize: 72, lineHeight: 1 }}>{fmtInt(n.tradeCount)}</span>
        <span style={{ fontSize: 14 }}>{n.tradeCount === 1 ? 'trade' : 'trades'} on this wallet in {w.year}</span>
        <span style={{ fontSize: 11, opacity: 0.75 }}>
          Up to {new Date(w.dataUntil).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })} UTC. The last 24 hours show up tomorrow.
        </span>
      </div>
      <div data-fx="popkids" className="grid2">
        {tiles.map((t) => (
          <div key={t.k} className="tile">
            <span style={{ fontSize: 11 }}>{t.k}</span>
            <span className="display" style={{ fontSize: 22 }}>{t.v}</span>
            <span style={{ fontSize: 12 }}>{t.d}</span>
          </div>
        ))}
      </div>
      {n.tradeCount < SMALL_SAMPLE ? (
        <Caveat tone="light">Only {fmtInt(n.tradeCount)} {n.tradeCount === 1 ? 'trade' : 'trades'} this year, so treat the rest as a small sample. Some screens may have nothing to show.</Caveat>
      ) : (
        max > 0 && (
          <div data-fx="up" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div data-fx="growykids" style={{ height: 96, display: 'flex', alignItems: 'flex-end', gap: 5 }} aria-hidden="true">
              {n.monthly.map((m, i) => (
                <div key={i} style={{ flex: 1, height: `${Math.max(2, (m / max) * 100)}%`, background: m === max ? '#C6FF3D' : '#FFFFFF', borderRadius: '4px 4px 0 0' }} />
              ))}
            </div>
            <div style={{ display: 'flex', gap: 5, fontSize: 10, textAlign: 'center' }} aria-hidden="true">
              {'JFMAMJJASOND'.split('').map((m, i) => <span key={i} style={{ flex: 1 }}>{m}</span>)}
            </div>
          </div>
        )
      )}
      {busiest && busiestCount !== null && n.tradeCount >= SMALL_SAMPLE && (
        <p data-fx="up" className="display" style={{ margin: 0, fontSize: 17, lineHeight: 1.35 }}>
          Busiest month: {busiest}, {fmtInt(busiestCount)} trades.{busiestCount >= 100 ? ' Your thumb deserves a pension.' : ''}
        </p>
      )}
    </>
  );
}

// ---------- PnL ----------

function pnlRoast(total: number) {
  if (total <= -1000) return "You didn't lose money. You donated liquidity.";
  if (total < -1) return 'Small losses. Expensive lessons, cheap tuition.';
  if (total < 1) return 'Perfectly balanced. Like nothing happened.';
  if (total < 1000) return 'Green is green. Nobody needs to know how much.';
  return 'Okay chef. Somebody had a year.';
}

export function Pnl({ w }: { w: FullWrap }) {
  const { totalUsd, realizedUsd, unrealizedUsd } = w.pnl;
  const cents = Math.round(Math.abs(totalUsd) * 100) % 100;
  const flat = w.ladder.bucket === 'flat';
  const you = LADDER.findIndex((l) => l.bucket === w.ladder.bucket);
  const youRow = you >= 0 ? LADDER[you] : null;
  const maxPct = Math.max(...LADDER.map((l) => l.crowdPct));
  const stamp = flat ? 'DEAD EVEN.' : youRow ? (youRow.crowdPct < 3 ? (youRow.win ? 'RARE. AND GOOD.' : 'RARE. NOT GOOD.') : 'ONE OF MANY.') : null;
  const mostlyOnPaper = Math.abs(realizedUsd) < 1 && Math.abs(unrealizedUsd) >= 1;

  return (
    <>
      <p data-fx="sweep" className="kicker">YOUR {w.year} PNL (PROFIT AND LOSS)</p>
      <div data-fx="up" className="display" style={{ display: 'flex', alignItems: 'baseline', lineHeight: 1 }}>
        <span data-fx="count" data-to={Math.trunc(totalUsd)} data-format="usd" style={{ fontSize: 56 }}>{fmtUsd(totalUsd)}</span>
        <span style={{ fontSize: 24 }}>.{String(cents).padStart(2, '0')}</span>
      </div>
      <p data-fx="up" style={{ margin: 0, fontSize: 12 }}>
        Sold: {fmtUsd(realizedUsd, { signed: true })} · Still holding: {fmtUsd(unrealizedUsd, { signed: true })}
      </p>
      <Bubble>{pnlRoast(totalUsd)}</Bubble>
      {mostlyOnPaper ? (
        <Caveat>You have not closed a trade at a profit or loss yet, so all of this is on paper and there is no ranking to show.</Caveat>
      ) : (
        <div data-fx="up" style={{ position: 'relative', background: '#0B0B0F', color: '#F4F4F0', borderRadius: 20, padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <p style={{ margin: 0, fontSize: 11, letterSpacing: '.12em', color: '#9A9AA6' }}>WHERE YOUR SOLD TRADES LAND</p>
          {LADDER.map((l, i) => {
            const isYou = i === you;
            const bar = isYou ? (l.win ? '#C6FF3D' : '#FF4D2E') : l.win ? '#3DDC97' : '#8B8D98';
            return (
              <div key={l.bucket} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: isYou ? 700 : 400, color: isYou ? bar : undefined }}>
                  <span>{l.bucket}{isYou ? ' (you)' : ''}</span><span>{l.crowdPct}%</span>
                </div>
                <div style={{ height: 8, borderRadius: 4, background: '#22232B', overflow: 'hidden' }}>
                  <div data-fx="growx" style={{ height: '100%', width: `${Math.max(3, (l.crowdPct / maxPct) * 100)}%`, background: bar, borderRadius: 4 }} />
                </div>
              </div>
            );
          })}
          {stamp && (
            <div data-fx="stamp" className="display" style={{ position: 'absolute', right: 12, top: -20, background: '#C6FF3D', color: '#0B0B0F', border: '3px solid #0B0B0F', borderRadius: 12, padding: '6px 10px', fontSize: 14, transform: 'rotate(-8deg)' }}>{stamp}</div>
          )}
        </div>
      )}
      {!mostlyOnPaper && (
        <p data-fx="up" style={{ margin: 0, fontSize: 11, lineHeight: 1.5 }}>Crowd: pump.fun wallets, April 2026, realized PnL. Source: CoinGecko Research.</p>
      )}
    </>
  );
}

// ---------- top calls ----------

export function TopCalls({ w }: { w: FullWrap }) {
  const calls = w.topCalls;
  if (!calls.length) {
    return (
      <>
        <p data-fx="sweep" className="kicker">YOUR TOP CALLS</p>
        <p data-fx="slam" className="display" style={{ margin: 0, fontSize: 44, lineHeight: 1.05 }}>No winners. Yet.</p>
        {w.mostTraded && (
          <div data-fx="left" className="call-row" style={{ gap: 12 }}>
            <TokenLogo address={w.mostTraded.address} symbol={w.mostTraded.symbol} size={40} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
              <span style={{ fontSize: 11, letterSpacing: '.1em' }}>YOUR MAIN CHARACTER</span>
              <span className="display" style={{ fontSize: 20, overflow: 'hidden', textOverflow: 'ellipsis' }}>{tokenName(w.mostTraded)}</span>
              <span style={{ fontSize: 13 }}>
                {fmtUsdCompact(w.mostTraded.volumeUsd)} traded over {fmtInt(w.mostTraded.tradeCount)} {w.mostTraded.tradeCount === 1 ? 'trade' : 'trades'}
                {w.mostTraded.pnlUsd !== null ? `, ${fmtUsd(w.mostTraded.pnlUsd, { signed: true })}` : ''}
              </span>
            </div>
          </div>
        )}
        <p data-fx="up" className="body">
          {w.numbers.sellCount === 0
            ? "You haven't sold anything this year, so there is no closed win to celebrate."
            : 'None of the tokens you sold this year went for more than you paid.'}
        </p>
        <Caveat>We only count tokens with at least $20 of buys, and only profits you actually took by selling.</Caveat>
        <Bubble>Next year's top call is still out there.</Bubble>
      </>
    );
  }
  const [best, ...rest] = calls;
  const held = fmtDays(best.daysHeld);
  return (
    <>
      <p data-fx="sweep" className="kicker">{calls.length === 1 ? 'YOUR ONLY WINNING CALL' : `YOUR TOP ${calls.length} CALLS`}</p>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span data-fx="zoomin"><TokenLogo address={best.address} symbol={best.symbol} size={52} /></span>
        <p data-fx="chars" className="display" style={{ margin: 0, fontSize: tokenName(best).length > 7 ? 30 : 44, lineHeight: 1, overflowWrap: 'anywhere' }}>{tokenName(best)}</p>
      </div>
      <div data-fx="up" className="display" style={{ display: 'flex', alignItems: 'baseline', lineHeight: 1 }}>
        <span style={{ fontSize: 76 }}>+</span>
        <span data-fx="count" data-to={Math.round(best.gainPct)} data-dur="1.2" style={{ fontSize: 76 }}>{fmtInt(best.gainPct)}</span>
        <span style={{ fontSize: 34 }}>%</span>
      </div>
      <p data-fx="up" className="body">
        {fmtUsd(best.profitUsd, { signed: true })}{held ? ` in ${held}` : ''}. Bought early, sold into strength. Textbook.
      </p>
      {rest.length > 0 && (
        <div data-fx="popkids" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {rest.map((c, i) => (
            <div key={c.address} className="call-row">
              <span style={{ fontSize: 13, width: 24 }}>#{i + 2}</span>
              <TokenLogo address={c.address} symbol={c.symbol} size={26} />
              <span className="display" style={{ flexGrow: 1, fontSize: 16, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{tokenName(c)}</span>
              <span style={{ fontSize: 13 }}>{fmtUsd(c.profitUsd, { signed: true })}</span>
              <span className="display" style={{ fontSize: 16, minWidth: 64, textAlign: 'right' }}>{fmtPct(c.gainPct)}</span>
            </div>
          ))}
        </div>
      )}
      <Bubble tilt={2} size={15}>Out of {fmtInt(w.numbers.tradeCount)} trades, {calls.length === 1 ? 'this one paid' : `these ${calls.length} paid`}.</Bubble>
      <Confetti />
    </>
  );
}

function Confetti() {
  const pal = ['#0B0B0F', '#FF4D2E', '#6C4BFF', '#2F5BFF', '#FFFFFF'];
  return (
    <div data-fx="burst" data-at=">-0.6" aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {Array.from({ length: 28 }, (_, p) => (
        <div key={p} style={{ position: 'absolute', left: '50%', top: '46%', width: p % 3 ? 10 : 14, height: p % 2 ? 6 : 14, borderRadius: p % 4 === 0 ? '50%' : 2, background: pal[p % 5], opacity: 0 }} />
      ))}
    </div>
  );
}

// ---------- hold score ----------

const HOLD_COPY: Record<FullWrap['holdScore']['status'], string> = {
  ok: 'Not enough closed trades to score you.',
  no_sells: 'Never sold a thing. Diamond hands, or forgot the password?',
  only_winners: 'Every token you sold was a winner. No losers to compare.',
  only_losers: 'Every token you sold was a loser. No winners to compare.',
};

export function HoldScore({ w }: { w: FullWrap }) {
  const { score, status, avgWinnerHoldDays: win, avgLoserHoldDays: lose } = w.holdScore;
  const known = score !== null && win !== null && lose !== null;
  const shown = known ? score : 50;
  const theta = Math.PI * (1 - shown / 100);
  const x = 150 + 120 * Math.cos(theta);
  const y = 150 - 120 * Math.sin(theta);
  const color = !known ? '#8B8D98' : shown < 50 ? '#FF4D2E' : '#0E9F6E';
  const maxDays = known ? Math.max(win, lose, 0.01) : 1;
  const ratio = known && win > 0 ? lose / win : null;

  return (
    <>
      <p data-fx="sweep" className="kicker" style={{ color: '#3A3D48' }}>HOLD SCORE</p>
      <div data-fx="up" style={{ position: 'relative', width: 300, maxWidth: '100%', height: 166, alignSelf: 'center' }}>
        <svg width="100%" height="166" viewBox="0 0 300 166" aria-hidden="true">
          <path d="M30 150 A120 120 0 0 1 270 150" fill="none" stroke="#DCDDE3" strokeWidth="22" strokeLinecap="round" />
          {shown > 0 && <path data-fx="draw" data-dur="1.4" d={`M30 150 A120 120 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`} fill="none" stroke={color} strokeWidth="22" strokeLinecap="round" />}
        </svg>
        <div className="display" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, textAlign: 'center' }}>
          {known ? <span data-fx="count" data-to={score} data-dur="1.4" data-at="<" style={{ fontSize: 56 }}>{score}</span> : <span style={{ fontSize: 56 }}>?</span>}
          <span style={{ fontSize: 16 }}> /100</span>
        </div>
      </div>
      {known ? (
        <>
          <div data-fx="up" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              { label: 'Winners: you held', d: win, c: '#0E9F6E' },
              { label: 'Losers: you held', d: lose, c: '#E5484D' },
            ].map((r) => (
              <div key={r.label} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span>{r.label}</span><span style={{ fontWeight: 700 }}>{fmtDays(r.d)}</span></div>
                <div style={{ height: 12, borderRadius: 6, background: '#DCDDE3', overflow: 'hidden' }}>
                  <div data-fx="growx" style={{ height: '100%', width: `${Math.max(3, (r.d / maxDays) * 100)}%`, background: r.c, borderRadius: 6 }} />
                </div>
              </div>
            ))}
          </div>
          {lose > win ? (
            <>
              <p data-fx="up" className="body" style={{ color: '#3A3D48' }}>
                You sold winners {ratio && ratio >= 1.5 ? `${fmtInt(ratio)} times` : ''} faster than losers. Researchers call this the disposition effect: cutting gains short and letting losses run. Almost everyone does it.
              </p>
              <Bubble fg="#F4F4F0">Paper hands on winners. Diamond hands on losers. Iconic. Backwards.</Bubble>
            </>
          ) : (
            <>
              <p data-fx="up" className="body" style={{ color: '#3A3D48' }}>You let winners run longer than losers. Most traders do the opposite.</p>
              <Bubble fg="#F4F4F0">Cut losers, ride winners. Who taught you this?</Bubble>
            </>
          )}
        </>
      ) : (
        <>
          <p data-fx="up" className="display" style={{ margin: 0, fontSize: 24, lineHeight: 1.2 }}>{HOLD_COPY[status]}</p>
          <Caveat>
            The hold score compares how long you held tokens you sold at a profit with tokens you sold at a loss, so it needs at least one of each.
          </Caveat>
        </>
      )}
    </>
  );
}

// ---------- paper hands ----------

function climb(multiple: number) {
  // Flat-ish until the sale at x=90, then up to a height that grows with the multiple.
  const top = 176 - Math.min(158, Math.max(50, Math.log10(multiple) * 110));
  const pts: [number, number][] = [[0, 176], [30, 166], [60, 170], [90, 156]];
  const steps = 8;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const wobble = i % 2 ? 6 : -4;
    pts.push([90 + t * 252, 156 - (156 - top) * t ** 1.4 + (i < steps ? wobble : 0)]);
  }
  return pts.map(([a, b]) => `${a.toFixed(0)},${b.toFixed(0)}`).join(' ');
}

export function PaperHandsScreen({ w }: { w: FullWrap }) {
  const ph = w.paperHands;
  if (!ph) {
    const neverSold = w.numbers.sellCount === 0;
    return (
      <>
        <p data-fx="sweep" className="kicker">PAPER HANDS MOMENT</p>
        <h1 data-fx="chars" className="display" style={{ margin: 0, fontSize: 40, lineHeight: 1.05 }}>{neverSold ? 'You never sold.' : 'No regrets here.'}</h1>
        <p data-fx="up" className="body">
          {neverSold
            ? 'Not a single sale this year, so nothing pumped after you let go. Diamond hands, or a forgotten seed phrase.'
            : 'Nothing you sold went on to more than 1.5x after you sold it. Your exits were fine.'}
        </p>
        <Bubble fg="#FFD23F">Rare W.</Bubble>
      </>
    );
  }
  const name = tokenName(ph);
  const mult = ph.multiple >= 10 ? fmtInt(ph.multiple) : ph.multiple.toFixed(1);
  return (
    <>
      <p data-fx="sweep" className="kicker">PAPER HANDS MOMENT</p>
      <h1 data-fx="up" className="display" style={{ margin: 0, fontSize: 32, lineHeight: 1.1, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        You sold <TokenLogo address={ph.address} symbol={ph.symbol} size={34} ring="#FFD23F" /> {name}.
      </h1>
      <div data-fx="up" style={{ position: 'relative', background: '#0B0B0F', borderRadius: 22, padding: '20px 12px 12px' }}>
        <svg viewBox="0 0 342 210" role="img" aria-label={`${name} price after you sold: it climbed to ${mult} times your sell price`} style={{ display: 'block', width: '100%', height: 'auto' }}>
          <line x1="90" y1="10" x2="90" y2="200" stroke="#5A5A66" strokeWidth="1.5" strokeDasharray="4 5" />
          <polyline data-fx="draw" data-dur="1.8" points={climb(ph.multiple)} fill="none" stroke="#C6FF3D" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <circle data-fx="pop" data-at="<0.5" cx="90" cy="156" r="8" fill="#FF4D2E" stroke="#0B0B0F" strokeWidth="3" />
          <text x="100" y="190" fill="#F4F4F0" fontFamily="JetBrains Mono, monospace" fontSize="13">you sold here</text>
        </svg>
        <div data-fx="stamp" data-at=">" className="display" style={{ position: 'absolute', right: 14, top: -22, width: 92, height: 92, borderRadius: '50%', background: '#FF4D2E', border: '4px solid #0B0B0F', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: mult.length > 3 ? 20 : 26, color: '#0B0B0F', transform: 'rotate(-12deg)' }}>{mult}x</div>
      </div>
      <p data-fx="up" className="body">
        It did {mult}x without you, meaning the price is now {mult} times what you sold at.
        {ph.leftOnTableUsd >= 1 ? ` That is ${fmtUsd(ph.leftOnTableUsd)} left on the table.` : ''}
      </p>
      <div data-fx="up" style={{ background: 'rgba(11,11,15,.08)', borderRadius: 18, padding: 16 }}>
        <p className="body" style={{ margin: 0 }}>That one stings, and it is normal. The boring fix: decide your exit before you buy, not after.</p>
      </div>
    </>
  );
}
