// The story screens from the V3 design, filled from the wrap. Every screen copes with
// missing data: it shows a plain caveat instead of a number it does not have.
import type { ReactNode } from 'react';
import type { FullWrap } from '../types';
import TokenLogo from '../tokens/TokenLogo';
import { fmtDays, fmtInt, fmtPct, fmtUsd, fmtUsdCompact, tokenName } from '../lib/format';
import { Chips, Headline, Hero, Kicker, Label, Panel, Stats } from './kit';

import { LADDER } from '../lib/ladder';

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

export function VerdictIsIn() {
  return (
    <>
      <p data-fx="sweep" className="kicker">Almost done</p>
      <div data-fx="chars" className="display" style={{ display: 'flex', flexDirection: 'column', fontSize: 46, lineHeight: 1.05 }}>
        <span>The</span><span>verdict</span><span style={{ color: '#C6FF3D' }}>is in.</span>
      </div>
      <div data-loop="dots" aria-hidden="true" style={{ display: 'flex', gap: 10 }}>
        {[0, 1, 2].map((i) => <span key={i} style={{ width: 14, height: 14, borderRadius: '50%', background: '#FFFFFF' }} />)}
      </div>
      <p data-fx="up" className="body">Cook or cope, and you can't appeal.</p>
    </>
  );
}

// ---------- numbers ----------

const daysIn = (w: FullWrap) => Math.max(1, Math.round((Date.parse(w.dataUntil) - Date.UTC(w.year, 0, 1)) / 86_400_000));

export function Numbers({ w }: { w: FullWrap }) {
  const n = w.numbers;
  const max = Math.max(...n.monthly);
  const perDay = n.tradeCount / daysIn(w);
  const small = n.tradeCount < SMALL_SAMPLE;
  const headline =
    n.tradeCount >= 1000 ? 'You basically lived in your wallet.'
      : n.tradeCount >= 200 ? 'You were busy this year.'
        : !small ? 'You kept it fairly light.'
          : 'A quiet year on the charts.';
  return (
    <>
      <Kicker>Your wallet in numbers</Kicker>
      <Headline size={32}>{headline}</Headline>
      <Panel>
        <Hero label={`Trades in ${w.year}`} to={n.tradeCount} />
        <Stats
          items={[
            { label: 'Buys', value: fmtInt(n.buyCount), note: 'times you aped in' },
            { label: 'Sells', value: fmtInt(n.sellCount), note: n.sellCount ? 'times you got out' : 'never let go' },
            { label: 'Coins', value: fmtInt(n.tokensTouched), note: 'different tokens' },
            { label: 'Volume', value: fmtUsdCompact(n.volumeUsd), note: 'bought + sold' },
          ]}
        />
        {!small && max > 0 && (
          <div className="k-chart" aria-hidden="true">
            <div data-fx="growykids" data-at=">-0.4" className="k-bars">
              {n.monthly.map((m, i) => (
                <div
                  key={i}
                  title={`${fmtInt(m)} trades`}
                  // Square-root scale with a floor: one huge month would otherwise flatten the
                  // rest. Any month with trades gets a real bar; only empty months stay a stub.
                  style={{
                    height: m > 0 ? `${16 + 84 * Math.sqrt(m / max)}%` : '3%',
                    background: m === max ? '#C6FF3D' : m > 0 ? 'rgba(255,255,255,.42)' : 'rgba(255,255,255,.12)',
                  }}
                />
              ))}
            </div>
            <div className="k-months">{'JFMAMJJASOND'.split('').map((m, i) => <span key={i}>{m}</span>)}</div>
          </div>
        )}
      </Panel>
      <Chips
        items={[
          perDay >= 1 && `${perDay >= 10 ? fmtInt(perDay) : perDay.toFixed(1)} trades a day`,
        ]}
      />
      {small && (
        <Caveat tone="light">Only {fmtInt(n.tradeCount)} {n.tradeCount === 1 ? 'trade' : 'trades'} this year, so treat the rest as a small sample. Some screens may have nothing to show.</Caveat>
      )}
      <p data-fx="up" className="k-fine">
        Trades up to {new Date(w.dataUntil).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })} UTC. The last 24 hours show up tomorrow.
      </p>
    </>
  );
}

// ---------- PnL ----------

// Headline: say plainly what happened first, then the joke. No jargon.
function pnlHeadline(total: number) {
  if (total <= -1000) return 'You lost money. The market says thanks.';
  if (total < -1) return 'A small loss. Call it tuition.';
  if (total < 1) return 'You broke even. Perfectly balanced.';
  if (total < 1000) return 'You made money. Look at you.';
  return 'You made real money. Chef.';
}

// One plain sentence on where this result sits among other traders.
function crowdLine(i: number) {
  const row = LADDER[i];
  const winPct = Math.round(LADDER.filter((l) => l.win).reduce((t, l) => t + l.crowdPct, 0));
  if (row.win) {
    const top = LADDER.slice(0, i + 1).reduce((t, l) => t + l.crowdPct, 0);
    return top <= 50
      ? `That puts you in the top ${Math.round(top * 10) / 10}% of traders.`
      : `You're with the ${winPct} out of 100 who made money.`;
  }
  if (row.crowdPct < 10) return `Only 1 in ${fmtInt(Math.round(100 / row.crowdPct))} traders ${row.bucket.toLowerCase()}.`;
  return `You're with the ${100 - winPct} out of 100 who lost money.`;
}

const toneOf = (v: number) => (v >= 1 ? '#3DDC97' : v <= -1 ? '#FF6A4D' : '#FFFFFF');

export function Pnl({ w }: { w: FullWrap }) {
  const { totalUsd, realizedUsd, unrealizedUsd } = w.pnl;
  // Round once, to whole cents, then split: rounding dollars and cents apart turns $4,212.996 into $4,212.00.
  const totalCents = Math.round(Math.abs(totalUsd) * 100);
  const dollars = Math.floor(totalCents / 100);
  const cents = totalCents % 100;
  const flat = w.ladder.bucket === 'flat';
  const you = LADDER.findIndex((l) => l.bucket === w.ladder.bucket);
  const mostlyOnPaper = Math.abs(realizedUsd) < 1 && Math.abs(unrealizedUsd) >= 1;
  const lost = totalUsd <= -1;
  const winPct = Math.round(LADDER.filter((l) => l.win).reduce((t, l) => t + l.crowdPct, 0));
  // Where the "you" marker sits on the bar: the middle of your group.
  const before = you < 0 ? 0 : LADDER.slice(0, you).reduce((t, l) => t + l.crowdPct, 0);
  const mark = you < 0 ? 0 : Math.min(97, Math.max(3, before + LADDER[you].crowdPct / 2));
  const half = (v: number, sold: boolean) =>
    v <= -1 ? (sold ? 'gone for good' : 'on paper, can still change') : v >= 1 ? (sold ? 'in your pocket' : 'on paper, can still change') : 'nothing here';

  // The coins behind the total: biggest win, biggest loss, and the one traded most.
  // Each row only appears when the wrap has it; the same coin is never listed twice.
  const best = w.topCalls[0];
  const coins: { key: string; label: string; t: { address: string; symbol: string | null }; usd: number }[] = [];
  if (best && best.profitUsd >= 1) coins.push({ key: 'best', label: 'Biggest win', t: best, usd: best.profitUsd });
  if (w.worstToken && w.worstToken.lossUsd >= 1) coins.push({ key: 'worst', label: 'Biggest loss', t: w.worstToken, usd: -w.worstToken.lossUsd });
  const mt = w.mostTraded;
  if (mt && mt.pnlUsd !== null && Math.abs(mt.pnlUsd) >= 1 && !coins.some((c) => c.t.address === mt.address)) {
    coins.push({ key: 'most', label: 'Most traded', t: mt, usd: mt.pnlUsd });
  }

  return (
    <>
      <Kicker>Your {w.year} profit and loss</Kicker>
      <Headline size={28}>{pnlHeadline(totalUsd)}</Headline>
      <Panel>
        <Hero
          label={lost ? `Total lost in ${w.year}` : flat ? `Total in ${w.year}` : `Total made in ${w.year}`}
          to={dollars}
          format="usd"
          suffix={`.${String(cents).padStart(2, '0')}`}
          color={toneOf(totalUsd)}
          size={48}
        />
        <Stats
          items={[
            { label: 'On coins you sold', value: fmtUsd(realizedUsd, { signed: true }), tone: toneOf(realizedUsd), note: half(realizedUsd, true) },
            { label: 'On coins you still hold', value: fmtUsd(unrealizedUsd, { signed: true }), tone: toneOf(unrealizedUsd), note: half(unrealizedUsd, false) },
          ]}
        />
        {coins.length > 0 && (
          <div data-fx="upkids" data-at=">-0.2" className="k-coins">
            {coins.map((c) => (
              <div key={c.key} className="k-coin">
                <TokenLogo address={c.t.address} symbol={c.t.symbol} size={30} ring="#0B0B0F" />
                <div className="k-coin-name">
                  <span className="k-label">{c.label}</span>
                  <span className="display">{tokenName(c.t)}</span>
                </div>
                <span className="display k-coin-usd" style={{ color: toneOf(c.usd) }}>{fmtUsd(c.usd, { signed: true })}</span>
              </div>
            ))}
          </div>
        )}
      </Panel>
      {mostlyOnPaper ? (
        <Caveat>You haven't sold anything at a profit or loss yet. All of this is on paper, so there's nothing to compare.</Caveat>
      ) : !flat && you >= 0 ? (
        <Panel>
          <Label>On coins you sold: how you compare</Label>
          <p data-fx="up" className="k-crowd-line">{crowdLine(you)}</p>
          <div data-fx="up" className="k-crowd">
            <div className="k-crowd-you" style={{ left: `${mark}%` }}>You ▾</div>
            <div className="k-crowd-bar">
              {LADDER.map((l, i) => (
                <div
                  key={l.bucket}
                  title={`${l.bucket}: ${l.crowdPct}%`}
                  style={{
                    width: `${l.crowdPct}%`,
                    background: l.win ? '#3DDC97' : '#FF6A4D',
                    opacity: i === you ? 1 : 0.45,
                  }}
                />
              ))}
            </div>
            <div className="k-crowd-key">
              <span style={{ color: '#3DDC97' }}>{winPct} in 100 made money</span>
              <span style={{ color: '#FF6A4D' }}>{100 - winPct} in 100 lost</span>
            </div>
          </div>
        </Panel>
      ) : null}
      <Chips items={[flat ? 'Dead even' : null]} />
      {!mostlyOnPaper && !flat && <p data-fx="up" className="k-fine">We only compare sold coins, like the source: pump.fun wallets in April 2026, CoinGecko Research.</p>}
    </>
  );
}

// ---------- top calls ----------

export function TopCalls({ w }: { w: FullWrap }) {
  const calls = w.topCalls;
  if (!calls.length) {
    const mt = w.mostTraded;
    return (
      <>
        <Kicker>Your top calls</Kicker>
        <Headline size={40}>No winners yet.</Headline>
        {mt && (
          <Panel>
            <Hero label={`Your main character · ${tokenName(mt)}`} logo={mt} to={Math.round(mt.volumeUsd)} format="usd" size={40} />
            <Stats
              items={[
                { label: 'Trades on it', value: fmtInt(mt.tradeCount) },
                { label: 'PnL on it', value: mt.pnlUsd === null ? 'unknown' : fmtUsd(mt.pnlUsd, { signed: true }), tone: mt.pnlUsd === null ? undefined : toneOf(mt.pnlUsd) },
              ]}
            />
          </Panel>
        )}
        <p data-fx="up" className="body">
          {w.numbers.sellCount === 0
            ? "You haven't sold anything this year, so there's no closed win to celebrate."
            : 'None of the tokens you sold this year went for more than you paid.'}
        </p>
        <Caveat>We only count tokens with at least $20 of buys, and only profits you took by selling.</Caveat>
        <Bubble>Next year's top call is still out there.</Bubble>
      </>
    );
  }
  const [best, ...rest] = calls;
  const held = fmtDays(best.daysHeld);
  const headline = best.gainPct >= 300 ? 'You caught a real one.' : best.gainPct >= 100 ? 'You doubled up at least once.' : 'A win is a win.';
  return (
    <>
      <Kicker>{calls.length === 1 ? 'Your only winning call' : `Your top ${calls.length} calls`}</Kicker>
      <Headline size={32}>{headline}</Headline>
      <Panel>
        <Hero label={`Best call · ${tokenName(best)}`} logo={best} to={Math.round(best.gainPct)} prefix="+" suffix="%" size={50} />
        <Stats
          items={[
            { label: 'Profit', value: fmtUsd(best.profitUsd, { signed: true }), tone: '#3DDC97' },
            { label: 'Held', value: held ?? 'n/a' },
            { label: 'Multiple', value: `${(best.gainPct / 100 + 1).toFixed(1)}x` },
          ]}
        />
        {rest.length > 0 && (
          <div data-fx="upkids" data-at=">-0.3" className="k-rows">
            {rest.map((c, i) => (
              <div key={c.address} className="k-row">
                <span className="k-label">#{i + 2}</span>
                <TokenLogo address={c.address} symbol={c.symbol} size={22} ring="#0B0B0F" />
                <span className="display k-row-name">{tokenName(c)}</span>
                <span className="k-row-sub">{fmtUsd(c.profitUsd, { signed: true })}</span>
                <span className="display k-row-val">{fmtPct(c.gainPct)}</span>
              </div>
            ))}
          </div>
        )}
      </Panel>
      <Bubble tilt={2} size={15}>
        {w.winRecord
          ? <>{fmtInt(w.winRecord.wins)} of the {fmtInt(w.winRecord.sold)} coins you sold made money. That's {w.winRecord.pct}%.</>
          : <>Out of {fmtInt(w.numbers.tradeCount)} trades, {calls.length === 1 ? 'this one paid' : `these ${calls.length} paid`}.</>}
      </Bubble>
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
  const color = !known ? '#8B8D98' : shown < 50 ? '#FF6A4D' : '#3DDC97';
  const ratio = known && win > 0 ? lose / win : null;
  const backwards = known && lose > win;

  return (
    <>
      <Kicker color="#3A3D48">Hold score</Kicker>
      <Headline size={28}>
        {known ? (backwards ? 'Paper hands on winners, diamond hands on losers.' : 'You let your winners run.') : HOLD_COPY[status]}
      </Headline>
      <Panel>
        <Label>How long you held winners vs losers</Label>
        <div style={{ position: 'relative', width: 260, maxWidth: '100%', height: 146, alignSelf: 'center' }}>
          <svg width="100%" height="146" viewBox="0 0 300 166" aria-hidden="true">
            <path d="M30 150 A120 120 0 0 1 270 150" fill="none" stroke="#2A2B33" strokeWidth="22" strokeLinecap="round" />
            {shown > 0 && <path data-fx="draw" data-dur="1.4" data-at="<" d={`M30 150 A120 120 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`} fill="none" stroke={color} strokeWidth="22" strokeLinecap="round" />}
          </svg>
          <div className="display" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, textAlign: 'center', color }}>
            {known ? <span data-fx="count" data-to={score} data-dur="1.4" data-at="<" style={{ fontSize: 52 }}>{score}</span> : <span style={{ fontSize: 52 }}>?</span>}
            <span style={{ fontSize: 15, color: '#8E8E9A' }}> /100</span>
          </div>
        </div>
        {known && (
          <Stats
            items={[
              { label: 'Winners held', value: fmtDays(win), tone: '#3DDC97', note: 'before you sold' },
              { label: 'Losers held', value: fmtDays(lose), tone: '#FF6A4D', note: 'before you sold' },
            ]}
          />
        )}
      </Panel>
      <Chips
        items={[
          known && score >= 70 && 'Diamond hands',
          backwards && ratio !== null && ratio >= 1.5 && `Sold winners ${fmtInt(ratio)}x faster`,
          known && !backwards && 'Rare discipline',
        ]}
      />
      {known ? (
        <p data-fx="up" className="body" style={{ color: '#3A3D48' }}>
          {backwards
            ? 'Cutting gains short and letting losses run has a name: the disposition effect. Almost everyone does it.'
            : 'Most traders do the opposite: sell winners fast, hold losers forever.'}
        </p>
      ) : (
        <Caveat>The hold score compares how long you held tokens you sold at a profit with ones you sold at a loss. It needs at least one of each.</Caveat>
      )}
    </>
  );
}

// ---------- paper hands ----------

// Bought, sold and today's price as three points. Log scale: memecoin moves are multiples,
// and a 50x would otherwise flatten the other two points against the floor.
const PH_W = 342;
const PH_TOP = 34;
const PH_BOTTOM = 118;
function phPoints(prices: number[]) {
  const logs = prices.map((p) => Math.log(p));
  const lo = Math.min(...logs);
  const hi = Math.max(...logs);
  const span = hi - lo || 1;
  const xs = prices.length === 3 ? [36, PH_W / 2, PH_W - 36] : [70, PH_W - 70];
  return logs.map((l, i) => ({ x: xs[i], y: PH_BOTTOM - ((l - lo) / span) * (PH_BOTTOM - PH_TOP) }));
}

const price = (v: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumSignificantDigits: 3 }).format(v);

export function PaperHandsScreen({ w }: { w: FullWrap }) {
  const ph = w.paperHands;
  if (!ph) {
    const neverSold = w.numbers.sellCount === 0;
    return (
      <>
        <Kicker>Paper hands moment</Kicker>
        <Headline size={38}>{neverSold ? 'You never sold.' : 'No regrets here.'}</Headline>
        <Panel>
          <Hero label={neverSold ? `Sells in ${w.year}` : 'Coins that ran after you sold'} text="0" color="#3DDC97" />
          {!neverSold && (
            <Stats items={[{ label: 'Sells', value: fmtInt(w.numbers.sellCount) }, { label: 'Ran 1.5x+ after', value: 'none', tone: '#3DDC97' }]} />
          )}
        </Panel>
        <p data-fx="up" className="body">
          {neverSold
            ? 'Not a single sale this year, so nothing pumped after you let go. Diamond hands, or a forgotten seed phrase.'
            : 'Nothing you sold went on to more than 1.5x after you sold it. Your exits were fine.'}
        </p>
        <Chips items={[!neverSold && 'Clean exits']} />
        <Bubble fg="#FFD23F">Rare W.</Bubble>
      </>
    );
  }
  const name = tokenName(ph);
  const mult = ph.multiple >= 10 ? fmtInt(ph.multiple) : ph.multiple.toFixed(1);
  const now = ph.nowAt ?? ph.soldAt * ph.multiple;
  const steps = [
    ...(ph.boughtAt ? [{ label: 'BOUGHT', price: ph.boughtAt, color: '#FFFFFF' }] : []),
    { label: 'SOLD', price: ph.soldAt, color: '#FF6A4D' },
    { label: 'NOW', price: now, color: '#C6FF3D' },
  ];
  const pts = phPoints(steps.map((st) => st.price));
  const sold = pts[steps.length - 2];
  const last = pts[pts.length - 1];
  // What the sale itself made, so the screen tells both halves: what you got, what you missed.
  const madePct = ph.boughtAt ? (ph.soldAt / ph.boughtAt - 1) * 100 : null;
  const heldPct = ph.boughtAt ? (now / ph.boughtAt - 1) * 100 : null;
  return (
    <>
      <Kicker>Paper hands moment</Kicker>
      <Headline size={30}>You sold {name}. It kept going.</Headline>
      <Panel>
        <Hero label={`${name} since you sold`} logo={ph} text={`${mult}x`} color="#FF6A4D" size={50} />
        <svg viewBox={`0 0 ${PH_W} 168`} role="img" aria-label={`${name}: ${steps.map((st) => `${st.label.toLowerCase()} at ${price(st.price)}`).join(', ')}`} style={{ display: 'block', width: '100%', height: 'auto', overflow: 'visible' }}>
          {pts.length === 3 && (
            <line data-fx="draw" data-dur="0.6" data-at="<" x1={pts[0].x} y1={pts[0].y} x2={sold.x} y2={sold.y} stroke="#FFFFFF" strokeOpacity=".55" strokeWidth="4" strokeLinecap="round" />
          )}
          <line data-fx="draw" data-dur="0.9" data-at=">-0.1" x1={sold.x} y1={sold.y} x2={last.x} y2={last.y} stroke="#C6FF3D" strokeWidth="4" strokeLinecap="round" />
          <line x1={sold.x} y1={sold.y} x2={sold.x} y2="136" stroke="#5A5A66" strokeWidth="1.5" strokeDasharray="4 5" />
          {pts.map((pt, i) => (
            <g key={steps[i].label} data-fx="pop" data-at={i === 0 ? '<' : '<0.25'}>
              <circle cx={pt.x} cy={pt.y} r={steps[i].label === 'SOLD' ? 8 : 6} fill={steps[i].color} stroke="#0B0B0F" strokeWidth="3" />
              <text
                x={steps[i].label === 'SOLD' ? pt.x + 10 : pt.x}
                y={steps[i].label === 'SOLD' ? pt.y + 24 : pt.y - 14}
                textAnchor={steps[i].label === 'SOLD' ? 'start' : 'middle'}
                fill={steps[i].color} fontFamily="Geist Mono, monospace" fontWeight="800" fontSize="13">{price(steps[i].price)}</text>
            </g>
          ))}
          {pts.map((pt, i) => (
            <text key={`l${i}`} x={pt.x} y="160" textAnchor="middle" fill="#B4B4BE" fontFamily="Geist Mono, monospace" fontWeight="700" fontSize="11" letterSpacing="1">{steps[i].label === 'SOLD' ? 'You sold' : steps[i].label === 'BOUGHT' ? 'You bought' : 'Today'}</text>
          ))}
        </svg>
        <Stats
          items={[
            madePct !== null
              ? { label: 'Your sale made', value: fmtPct(madePct), tone: madePct >= 0 ? '#3DDC97' : '#FF6A4D' }
              : { label: 'You sold at', value: price(ph.soldAt) },
            heldPct !== null
              ? { label: 'Holding would be', value: fmtPct(heldPct), tone: '#C6FF3D' }
              : { label: 'Price today', value: price(now), tone: '#C6FF3D' },
            { label: 'Left on the table', value: ph.leftOnTableUsd >= 1 ? fmtUsd(ph.leftOnTableUsd) : 'under $1', tone: '#FF6A4D' },
          ]}
        />
      </Panel>
      <Bubble fg="#FFD23F">Everyone has a coin like this.</Bubble>
    </>
  );
}

// ---------- fees ----------

const usd2 = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const sol = (n: number) => `${n.toLocaleString('en-US', { maximumSignificantDigits: 3 })} SOL`;

export function FeesScreen({ w }: { w: FullWrap }) {
  const f = w.fees!;
  const usd = f.totalUsd;
  const share = usd !== null && w.numbers.volumeUsd > 0 ? (usd / w.numbers.volumeUsd) * 100 : null;
  const headline =
    share !== null && share >= 2 ? 'The fees took a real bite.' : usd !== null && usd >= 100 ? 'Small fees, and a lot of them.' : 'Cheap. Solana barely charged you.';
  const perTrade = usd !== null ? usd / f.transactions : null;
  return (
    <>
      <Kicker>What trading cost you</Kicker>
      <Headline size={30}>{headline}</Headline>
      <Panel>
        <Hero label={`Network fees in ${w.year}`} text={usd !== null ? usd2(usd) : sol(f.totalSol)} color="#FFD23F" size={48} />
        <Stats
          items={[
            { label: 'Paid in SOL', value: sol(f.totalSol) },
            { label: 'Transactions', value: fmtInt(f.transactions) },
            { label: 'Per trade', value: perTrade !== null ? (perTrade < 0.01 ? '< $0.01' : usd2(perTrade)) : sol(f.avgFeeSol) },
          ]}
        />
      </Panel>
      <p data-fx="up" className="k-explain">
        Every Solana transaction pays a small fee to the network. These come straight from the blockchain.
      </p>
      <Chips items={[share !== null && share >= 0.5 && `${share >= 10 ? fmtInt(share) : share.toFixed(1)}% of everything you traded`]} />
      <p data-fx="up" className="k-fine">
        {f.estimated ? `Worked out from ${fmtInt(f.sampled)} of your ${fmtInt(f.transactions)} transactions. ` : ''}
        Network fees only: trading apps like pump.fun take their own cut on top.
      </p>
    </>
  );
}

// ---------- coin of the year ----------

const day = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const times = (x: number) => `${x >= 100 ? fmtInt(x) : x >= 10 ? Math.round(x) : x.toFixed(1)}x`;

export function CoinOfYearScreen({ w }: { w: FullWrap }) {
  const c = w.coinOfYear!;
  const name = c.symbol ?? c.name;
  const caught = c.yourTrades !== null && c.yourTrades > 0;
  const headline = caught ? 'You caught the coin of the year.' : c.yourTrades === 0 ? 'You missed the coin of the year.' : 'The coin of the year.';
  const now = c.nowMultiple === null ? 'n/a' : c.nowMultiple >= 1 ? times(c.nowMultiple) : `-${fmtInt((1 - c.nowMultiple) * 100)}%`;
  const nowTone = c.nowMultiple === null ? undefined : c.nowMultiple >= 1 ? '#3DDC97' : '#FF6A4D';
  return (
    <>
      <Kicker>Solana's coin of {w.year}</Kicker>
      <Headline size={30}>{headline}</Headline>
      <Panel>
        <Hero
          label={`${name} at its peak`}
          text={times(c.peakMultiple)}
          color="#C6FF3D"
          size={56}
          logo={c.address ? { address: c.address, symbol: c.symbol } : null}
        />
        <p data-fx="up" className="k-explain k-explain-dark">
          {c.name} launched on {day(c.launchedAt)}. {c.peakAt ? `By ${day(c.peakAt)}` : 'At its peak'} it was worth {times(c.peakMultiple)} its first-day price.
        </p>
        <Stats
          items={[
            { label: 'Launched', value: day(c.launchedAt) },
            { label: 'Peaked', value: c.peakAt ? day(c.peakAt) : 'n/a' },
            { label: 'Today vs day 1', value: now, tone: nowTone },
          ]}
        />
      </Panel>
      <Chips items={[caught && `You traded it ${fmtInt(c.yourTrades!)} time${c.yourTrades === 1 ? '' : 's'}`]} />
      <p data-fx="up" className="k-fine">
        The biggest rise from first-day price to peak among CoinGecko's Solana meme coins launched in {w.year}.
      </p>
    </>
  );
}

// ---------- where and when ----------

const fmtDay = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

export function HabitsScreen({ w }: { w: FullWrap }) {
  const n = w.numbers;
  const ex = n.exchanges;
  const top = ex[0];
  const totalTrades = ex.reduce((sum, e) => sum + e.trades, 0) || 1;
  const streak = n.longestStreak;
  const big = n.biggestDay;
  const share = top ? Math.round((100 * top.trades) / Math.max(1, n.tradeCount)) : 0;
  const headline = !top
    ? 'Your trading, by the calendar.'
    : ex.length === 1
      ? `${top.name}, and only ${top.name}.`
      : share >= 50
        ? `${top.name} was your second home.`
        : `You got around: ${ex.length} exchanges.`;
  return (
    <>
      <Kicker>Where and when you traded</Kicker>
      <Headline size={30}>{headline}</Headline>
      <Panel>
        <Hero label={`Days you traded in ${w.year}`} to={n.activeDays} suffix={` / ${daysIn(w)}`} size={48} />
        <Stats
          items={[
            streak
              ? { label: 'Longest streak', value: `${fmtInt(streak.days)} ${streak.days === 1 ? 'day' : 'days'}`, note: streak.days > 1 ? `${fmtDay(streak.from)} to ${fmtDay(streak.to)}` : 'in a row' }
              : { label: 'Longest streak', value: 'n/a' },
            big
              ? { label: 'Biggest day', value: fmtDay(big.date), note: `${fmtUsdCompact(big.volumeUsd)} moved · ${fmtInt(big.trades)} ${big.trades === 1 ? 'trade' : 'trades'}` }
              : { label: 'Biggest day', value: 'n/a' },
          ]}
        />
        {ex.length > 0 && (
          <div className="k-dex">
            <Label>Where your trades went</Label>
            <div data-fx="upkids" data-at=">-0.3" className="k-dex-rows">
              {ex.map((e) => {
                const pct = (100 * e.trades) / totalTrades;
                return (
                  <div key={e.name} className="k-dex-row">
                    <span className="display k-dex-name">{e.name}</span>
                    <div className="k-dex-track"><div data-fx="growx" data-at="<" style={{ width: `${Math.max(3, pct)}%` }} /></div>
                    <span className="display k-dex-val">{fmtInt(e.trades)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Panel>
      <p data-fx="up" className="k-fine">CoinGecko names the exchange from each trade's pool. Days are in UTC.</p>
    </>
  );
}
