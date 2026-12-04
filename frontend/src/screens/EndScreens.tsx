import { useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { toPng } from 'html-to-image';
import type { FullWrap, Wrap } from '../types';
import TokenLogo from '../tokens/TokenLogo';
import { fetchWrap, SOLANA_ADDRESS, WrapError } from '../lib/api';
import { extractAddress } from '../lib/normalize';
import { fmtInt, fmtPct, fmtUsd, shortAddress, tokenName } from '../lib/format';
import { badges, rarity, TAGLINES } from '../lib/badges';


// ---------- verdict + share card ----------
//
// The card is the poster people screenshot, so it carries everything on its own:
// verdict, who you are, where you rank, one hero number, three supporting stats and
// the badges you earned. It reveals one beat at a time, biggest to smallest, and ends
// on the reward (badges, then a gloss sweep) before the Share button starts to pulse.

const CARD_W = 1080; // exported image width; the card is 4:5, so 1080 x 1350

export function VerdictScreen({ w }: { w: FullWrap }) {
  const [usd, setUsd] = useState(false);
  const [sharing, setSharing] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const fitRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, height: 0 });
  const cook = w.verdict === 'COOK';

  // The Share button and the PnL switch must stay on screen, so the card shrinks to the
  // room that is left. Scaling (not resizing) keeps its layout, and the exported image is
  // drawn from the card itself at full size, so it is unaffected.
  useLayoutEffect(() => {
    const box = fitRef.current;
    const card = cardRef.current;
    const screen = box?.closest<HTMLElement>('.screen');
    if (!box || !card || !screen) return;
    const measure = () => {
      const cs = getComputedStyle(screen);
      const gap = parseFloat(cs.rowGap) || 0;
      const others = [...screen.children].filter((el) => el !== box) as HTMLElement[];
      const used = others.reduce((sum, el) => sum + el.offsetHeight, 0) + gap * others.length;
      const room = screen.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - used;
      const h = card.offsetHeight;
      const scale = Math.max(0.55, Math.min(1, room / h));
      setFit((f) => (Math.abs(f.scale - scale) < 0.005 && f.height === h ? f : { scale, height: h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(screen);
    ro.observe(card);
    for (const el of screen.children) if (el !== box) ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const best = w.topCalls[0];
  const n = w.numbers;
  const rank = rarity(w);
  const earned = badges(w);
  const days = Math.max(1, Math.round((Date.parse(w.dataUntil) - Date.UTC(w.year, 0, 1)) / 86_400_000));
  const site = typeof location !== 'undefined' ? location.host : 'cook-or-cope';

  // A link straight into this wallet's wrap: anyone who opens it sees the same story.
  const [copied, setCopied] = useState(false);
  async function copyLink() {
    const url = `${location.origin}/?w=${encodeURIComponent(w.wallet)}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt('Copy this link', url);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function share() {
    const card = cardRef.current;
    if (!card) return;
    setSharing('Making your card...');
    const ratio = CARD_W / card.offsetWidth;
    const render = (skipImages: boolean) =>
      toPng(card, {
        pixelRatio: ratio,
        cacheBust: true,
        // Logos from another site can refuse to be drawn into a picture: then draw without them.
        // The gloss is a reveal effect, not part of the picture.
        filter: (node) => !(node instanceof HTMLElement && node.classList.contains('sc-shine')) && !(skipImages && node instanceof HTMLImageElement),
      });
    try {
      const dataUrl = await render(false).catch(() => render(true));
      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], `cook-or-cope-${w.year}.png`, { type: 'image/png' });
      const brag = best ? ` Best call: ${tokenName(best)} ${fmtPct(best.gainPct)}.` : '';
      const text = `I got ${w.verdict} on Cook or Cope ${w.year}: ${w.traderType}.${brag} Get yours: ${location.origin}`;
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text });
        setSharing(null);
      } else {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = file.name;
        a.click();
        setSharing('Card saved to your downloads. Post it.');
      }
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') setSharing(null);
      else setSharing('Could not make the card. A screenshot works too.');
    }
  }

  const monthMax = Math.max(1, ...n.monthly);

  // The hero: the best call is always a flex. No best call, then the sheer trade count.
  const hero = best
    ? { label: `BEST CALL · ${tokenName(best).toUpperCase()}`, value: Math.round(best.gainPct), prefix: '+', suffix: '%', logo: best }
    : { label: `TRADES IN ${w.year}`, value: n.tradeCount, prefix: '', suffix: '', logo: null };

  // Three supporting stats. Money only when they choose to show it.
  const stats: { label: string; value: string; tone?: string }[] = [
    best ? { label: 'TRADES', value: `${fmtInt(n.tradeCount)}` } : { label: 'PER DAY', value: (n.tradeCount / days).toFixed(n.tradeCount / days >= 10 ? 0 : 1) },
    { label: 'COINS', value: fmtInt(n.tokensTouched) },
    usd
      ? { label: 'YEAR PNL', value: fmtUsd(w.pnl.totalUsd, { signed: true }), tone: w.pnl.totalUsd >= 0 ? '#3DDC97' : '#FF6A4D' }
      : w.winRecord
        ? { label: 'WIN RATE', value: `${w.winRecord.pct}%` }
        : { label: 'DAYS ACTIVE', value: fmtInt(n.activeDays) },
  ];

  return (
    <>
      <p data-fx="sweep" className="kicker" style={{ color: '#9A9AA6' }}>THE VERDICT</p>

      {/* The flip turns this plain wrapper. Turning the card itself (rounded clip plus a big
          gradient) makes the browser repaint it every frame, which stalls mid-spin. */}
      <div ref={fitRef} className="sc-fit" style={fit.height ? { height: fit.height * fit.scale } : undefined}>
      <div className="sc-scale" style={{ transform: fit.scale < 1 ? `scale(${fit.scale})` : undefined }}>
      <div data-fx="flip" data-at="0.1" className="sc-flip">
      <div ref={cardRef} className={`sc ${cook ? 'sc-cook' : 'sc-cope'}`} aria-label={`Share card: ${w.verdict}, ${w.traderType}`}>
        <div className="sc-top">
          <span>COOK OR COPE · {w.year}</span>
          <span>{shortAddress(w.wallet)}</span>
        </div>

        <div className="sc-head">
          <p data-fx="stamp" data-at=">-0.25" className="sc-verdict display">{w.verdict}</p>
          {rank && <p data-fx="pop" data-at=">" className="sc-rank">{rank}</p>}
        </div>

        <div className="sc-id">
          <p data-fx="chars" data-at="<0.05" className="sc-type display">{w.traderType}</p>
          <p data-fx="up" data-at=">-0.3" className="sc-tag">{TAGLINES[w.traderType]}</p>
        </div>

        <div className="sc-mid">
          <div className="sc-row">
            <span className="sc-mini-label">MY YEAR, MONTH BY MONTH{n.longestStreak && n.longestStreak.days > 1 ? ` · ${n.longestStreak.days}-DAY STREAK` : ''}</span>
            <div data-fx="growykids" data-at=">-0.2" className="sc-months">
              {n.monthly.map((m, i) => (
                <div key={i} style={{ height: m > 0 ? `${18 + 82 * Math.sqrt(m / monthMax)}%` : '6%', opacity: m === monthMax ? 1 : m > 0 ? 0.55 : 0.2 }} />
              ))}
            </div>
          </div>
        </div>

        <div className="sc-panel">
          <div data-fx="up" data-at=">-0.1" className="sc-hero">
            <span className="sc-label">{hero.label}</span>
            <span className="sc-hero-row display">
              {hero.logo && <TokenLogo address={hero.logo.address} symbol={hero.logo.symbol} size={40} ring="#0B0B0F" />}
              <span className="sc-hero-num">
                {hero.prefix}<span data-fx="count" data-to={hero.value} data-dur="1.3" data-at="<">{fmtInt(hero.value)}</span>{hero.suffix}
              </span>
            </span>
          </div>
          <div data-fx="upkids" data-at=">-0.9" className="sc-stats">
            {stats.map((s) => (
              <div key={s.label} className="sc-stat">
                <span className="sc-label">{s.label}</span>
                <span className="display" style={{ color: s.tone }}>{s.value}</span>
              </div>
            ))}
          </div>
          {earned.length > 0 && (
            <div data-fx="popkids" data-at=">-0.1" className="sc-badges">
              {earned.map((b) => (
                <span key={b.id} className="sc-badge" title={b.detail}>
                  <b>{b.label}</b>
                  <small>{b.detail}</small>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="sc-foot">
          <span>{site}</span>
          <span>{w.attribution}</span>
        </div>
        <span data-fx="shine" data-at=">-0.1" className="sc-shine" aria-hidden="true" />
      </div>
      </div>
      </div>
      </div>

      <button data-fx="up" data-at="<" type="button" role="switch" aria-checked={usd} onClick={() => setUsd(!usd)} className="switch-row">
        <span>Show my PnL on the card</span>
        <span className="switch" data-on={usd}><span /></span>
      </button>
      <button data-fx="up" data-at="<0.05" data-loop="pulse" type="button" className="btn-share" onClick={share} disabled={sharing === 'Making your card...'}>
        {sharing === 'Making your card...' ? 'Plating it up...' : 'Share your card'}
      </button>
      {sharing && sharing !== 'Making your card...' && <p role="status" style={{ margin: 0, textAlign: 'center', fontSize: 12, color: '#D6D6DC' }}>{sharing}</p>}
      <div data-fx="up" data-at="<0.05" className="end-row">
        <button type="button" className="replay" onClick={() => window.dispatchEvent(new Event('coc:replay'))}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></svg>
          Replay my year
        </button>
        <button type="button" onClick={copyLink}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {copied ? <path d="M5 12l5 5L19 7" /> : <><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" /><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" /></>}
          </svg>
          {copied ? 'Link copied' : 'Copy link'}
        </button>
      </div>
    </>
  );
}

// ---------- duel ----------

type Row = { label: string; you: string; them: string; winner: 'you' | 'them' | 'tie' };

function compare(a: FullWrap, b: FullWrap): Row[] {
  const pick = (x: number, y: number, higherWins = true): Row['winner'] =>
    x === y ? 'tie' : (x > y) === higherWins ? 'you' : 'them';
  const best = (w: FullWrap) => w.topCalls[0]?.gainPct ?? -Infinity;
  const hold = (w: FullWrap) => (w.holdScore.score !== null && w.holdScore.avgWinnerHoldDays !== null && w.holdScore.avgLoserHoldDays !== null ? w.holdScore.score : null);
  const left = (w: FullWrap) => w.paperHands?.leftOnTableUsd ?? 0;
  const ha = hold(a);
  const hb = hold(b);
  return [
    { label: 'YEAR PNL', you: fmtUsd(a.pnl.totalUsd, { signed: true }), them: fmtUsd(b.pnl.totalUsd, { signed: true }), winner: pick(a.pnl.totalUsd, b.pnl.totalUsd) },
    { label: 'BEST CALL', you: a.topCalls[0] ? fmtPct(best(a)) : 'none', them: b.topCalls[0] ? fmtPct(best(b)) : 'none', winner: pick(best(a), best(b)) },
    { label: 'HOLD SCORE', you: ha === null ? 'n/a' : String(ha), them: hb === null ? 'n/a' : String(hb), winner: ha === null || hb === null ? 'tie' : pick(ha, hb) },
    { label: 'LEFT ON TABLE', you: fmtUsd(left(a)), them: fmtUsd(left(b)), winner: pick(left(a), left(b), false) },
  ];
}

export function DuelScreen({ w }: { w: FullWrap }) {
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [friend, setFriend] = useState<Wrap | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const address = w.wallet === 'demo' && !input.trim() ? 'demo-friend' : extractAddress(input);
    if (!address) return setError("Paste your friend's wallet address.");
    if (address === w.wallet) return setError("That's your own wallet. Find a friend.");
    if (!address.startsWith('demo') && !SOLANA_ADDRESS.test(address)) return setError("That doesn't look like a Solana wallet address.");
    setError(null);
    setBusy(true);
    try {
      setFriend(await fetchWrap(address));
    } catch (err) {
      setError(err instanceof WrapError ? err.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  }

  if (!friend) {
    return (
      <form onSubmit={submit} noValidate style={{ display: 'contents' }}>
        <p data-fx="sweep" className="kicker">DUEL MODE</p>
        <h1 data-fx="slam" className="display" style={{ margin: 0, fontSize: 40, lineHeight: 1.05 }}>Think your friend did worse?</h1>
        <p data-fx="up" className="body">Paste their wallet. Four rounds: PnL, best call, hold score, money left on the table.</p>
        <div data-fx="up" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label htmlFor="duel-wallet" style={{ fontSize: 12, letterSpacing: '.08em' }}>FRIEND'S WALLET</label>
          <input id="duel-wallet" className="wallet-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder={w.wallet === 'demo' ? 'Leave empty for a sample friend' : '7xKX...Gp9a'} autoComplete="off" spellCheck={false} maxLength={200} disabled={busy} aria-invalid={!!error} />
          {error && <p role="alert" style={{ margin: 0, fontSize: 13, fontWeight: 700 }}>{error}</p>}
        </div>
        <button data-fx="up" type="submit" className="btn-solid" disabled={busy}>{busy ? 'Scanning their bags...' : 'Start the duel'}</button>
      </form>
    );
  }

  if (friend.empty) {
    return (
      <>
        <p data-fx="sweep" className="kicker">DUEL MODE</p>
        <p data-fx="slam" className="display" style={{ margin: 0, fontSize: 40, lineHeight: 1.05 }}>WIN BY FORFEIT</p>
        <p data-fx="up" className="body">{shortAddress(friend.wallet)} made no trades in {friend.year}. You can't lose to someone who never played.</p>
        <button type="button" className="btn-solid" onClick={() => setFriend(null)}>Try another wallet</button>
      </>
    );
  }

  const rows = compare(w, friend as FullWrap);
  const youWins = rows.filter((r) => r.winner === 'you').length;
  const themWins = rows.filter((r) => r.winner === 'them').length;
  const title = youWins > themWins ? `YOU WIN ${youWins}–${themWins}` : youWins < themWins ? `YOU LOSE ${youWins}–${themWins}` : `DRAW ${youWins}–${themWins}`;
  const pill = (text: string, won: boolean, color: string) => (
    <span data-fx={won ? 'pop' : undefined} className="duel-pill" style={won ? { background: color, color: '#0B0B0F', fontWeight: 700, border: 'none' } : undefined}>{text}</span>
  );
  return (
    <>
      <p data-fx="sweep" className="kicker">DUEL MODE</p>
      <div className="grid2" style={{ gap: 12 }}>
        <div data-fx="left" style={{ background: '#0B0B0F', borderRadius: 18, padding: 14, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={{ fontSize: 11, color: '#C6FF3D' }}>YOU</span>
          <span className="display" style={{ fontSize: 15 }}>{w.traderType}</span>
        </div>
        <div data-fx="right" data-at="<" style={{ background: '#FF4D2E', color: '#0B0B0F', borderRadius: 18, padding: 14, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={{ fontSize: 11 }}>{shortAddress(friend.wallet).toUpperCase()}</span>
          <span className="display" style={{ fontSize: 15 }}>{friend.traderType ?? 'Mystery Trader'}</span>
        </div>
      </div>
      {rows.map((r, i) => (
        <div key={r.label} data-fx={i % 2 ? 'right' : 'left'} className="duel-row">
          {pill(r.you, r.winner === 'you', '#C6FF3D')}
          <span style={{ flexGrow: 1, textAlign: 'center', fontSize: 11 }}>{r.label}</span>
          {pill(r.them, r.winner === 'them', '#FF4D2E')}
        </div>
      ))}
      <p data-fx="slam" className="display" style={{ margin: '6px 0 0', alignSelf: 'center', fontSize: 36, lineHeight: 1 }}>{title}</p>
      <p data-fx="up" style={{ margin: 0, textAlign: 'center', fontSize: 14 }}>Loser buys suya. Those are the rules.</p>
      <button type="button" className="btn-link" onClick={() => setFriend(null)}>Duel someone else</button>
    </>
  );
}
