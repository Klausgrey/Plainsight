import { useRef, useState, type FormEvent } from 'react';
import { toPng } from 'html-to-image';
import type { FullWrap, Wrap } from '../types';
import TokenLogo from '../tokens/TokenLogo';
import { fetchWrap, SOLANA_ADDRESS, WrapError } from '../lib/api';
import { extractAddress } from '../lib/normalize';
import { fmtInt, fmtPct, fmtUsd, shortAddress, tokenName } from '../lib/format';
import { LADDER } from './StoryScreens';

function verdictLine(w: FullWrap) {
  const row = LADDER.find((l) => l.bucket === w.ladder.bucket);
  if (!row) return w.verdict === 'COOK' ? 'In the green for the year. Enjoy it.' : 'Break even, more or less. The comeback starts in January.';
  if (row.win) return `${row.bucket}: you're with the ${row.crowdPct}% of pump.fun wallets that did.`;
  return `${row.bucket}: only ${row.crowdPct}% of pump.fun wallets land here. The comeback starts in January.`;
}

// ---------- verdict + share card ----------

export function VerdictScreen({ w }: { w: FullWrap }) {
  const [usd, setUsd] = useState(false);
  const [sharing, setSharing] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const cook = w.verdict === 'COOK';
  const best = w.topCalls[0];
  const holdKnown = w.holdScore.score !== null && w.holdScore.avgWinnerHoldDays !== null && w.holdScore.avgLoserHoldDays !== null;

  async function share() {
    if (!cardRef.current) return;
    setSharing('Making your card...');
    const render = (skipImages: boolean) =>
      toPng(cardRef.current!, {
        pixelRatio: 3,
        backgroundColor: '#16161C',
        cacheBust: true,
        // Logos from another site can refuse to be drawn into a picture. Then we draw the card without them.
        filter: skipImages ? (node) => !(node instanceof HTMLImageElement) : undefined,
      });
    try {
      const dataUrl = await render(false).catch(() => render(true));
      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], `cook-or-cope-${w.year}.png`, { type: 'image/png' });
      const text = `I got ${w.verdict} on Cook or Cope ${w.year}: ${w.traderType}.`;
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text });
        setSharing(null);
      } else {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = file.name;
        a.click();
        setSharing('Card saved to your downloads.');
      }
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') setSharing(null);
      else setSharing('Could not make the card. Try a screenshot instead.');
    }
  }

  return (
    <>
      <p data-fx="sweep" className="kicker" style={{ color: '#9A9AA6' }}>THE VERDICT</p>
      <div data-fx="stamp" className="display" style={{ alignSelf: 'center', border: `6px solid ${cook ? '#C6FF3D' : '#FF4D2E'}`, color: cook ? '#C6FF3D' : '#FF4D2E', borderRadius: 16, padding: '4px 20px', fontSize: 84, lineHeight: 1, transform: 'rotate(-8deg)' }}>
        {w.verdict}
      </div>
      <p data-fx="up" style={{ margin: 0, textAlign: 'center', fontSize: 14, lineHeight: 1.5, color: '#D6D6DC' }}>{verdictLine(w)}</p>
      <div data-fx="flip" ref={cardRef} className="share-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#9A9AA6' }}>
          <span>COOK OR COPE {w.year}</span><span>{shortAddress(w.wallet)}</span>
        </div>
        <p className="display" style={{ margin: 0, fontSize: 20, color: '#C6FF3D' }}>{w.traderType}</p>
        <div className="grid2" style={{ gap: 12 }}>
          <Stat label="Best call">
            {best ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#3DDC97' }}>
                <TokenLogo address={best.address} symbol={best.symbol} size={20} ring="#16161C" />
                {tokenName(best)} {fmtPct(best.gainPct)}
              </span>
            ) : (
              <span style={{ color: '#9A9AA6' }}>None yet</span>
            )}
          </Stat>
          <Stat label="Hold score">{holdKnown ? `${w.holdScore.score} / 100` : <span style={{ color: '#9A9AA6' }}>Not enough data</span>}</Stat>
          <Stat label="Trades">{fmtInt(w.numbers.tradeCount)}</Stat>
          <Stat label="Year PnL">
            <span style={{ color: usd ? (w.pnl.totalUsd >= 0 ? '#3DDC97' : '#FF4D2E') : '#9A9AA6' }}>{usd ? fmtUsd(w.pnl.totalUsd, { signed: true }) : 'Hidden'}</span>
          </Stat>
        </div>
        <p style={{ margin: 0, fontSize: 10, color: '#6A6A76' }}>{w.attribution}</p>
      </div>
      <button data-fx="up" type="button" role="switch" aria-checked={usd} onClick={() => setUsd(!usd)} className="switch-row">
        <span>Show dollar amounts on card</span>
        <span className="switch" data-on={usd}><span /></span>
      </button>
      <button data-fx="up" type="button" className="btn-outline" onClick={share} disabled={sharing === 'Making your card...'}>
        Share card
      </button>
      {sharing && <p role="status" style={{ margin: 0, textAlign: 'center', fontSize: 12, color: '#D6D6DC' }}>{sharing}</p>}
    </>
  );
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
      <span style={{ fontSize: 11, color: '#9A9AA6' }}>{label}</span>
      <span className="display" style={{ fontSize: 15, overflowWrap: 'anywhere' }}>{children}</span>
    </div>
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
