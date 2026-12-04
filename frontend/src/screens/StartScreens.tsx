import { useId, useState, type FormEvent } from 'react';
import { connectPhantom } from '../lib/phantom';
import type { Wrap } from '../types';
import { fmtInt } from '../lib/format';
import type { ServerHealth } from '../lib/api';

export function Intro(p: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  /** A wallet address picked from Phantom: start the wrap straight away. */
  onConnect: (address: string) => void;
  error: string | null;
  busy: boolean;
  health: ServerHealth | 'checking';
}) {
  const id = useId();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    p.onSubmit();
  };
  const [phantomNote, setPhantomNote] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const connect = async () => {
    setPhantomNote(null);
    setConnecting(true);
    const r = await connectPhantom();
    setConnecting(false);
    if (r.ok) p.onConnect(r.address);
    else if (r.reason === 'rejected') setPhantomNote('No problem. Paste the address instead.');
    else if (r.reason === 'redirected') setPhantomNote("Phantom isn't installed here. Install it, or paste the address.");
    else setPhantomNote("Phantom didn't answer. Paste the address instead.");
  };
  return (
    <form onSubmit={submit} noValidate style={{ display: 'contents' }}>
      <p data-fx="sweep" className="kicker" style={{ color: '#9A9AA6' }}>SOLANA WRAPPED 2026</p>
      <div className="display" style={{ display: 'flex', flexDirection: 'column', lineHeight: 0.95 }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10 }}>
          <span data-fx="slam" style={{ fontSize: 84, color: '#C6FF3D', display: 'inline-block' }}>COOK</span>
          <svg data-fx="pop" width="48" height="64" viewBox="0 0 24 32" aria-hidden="true" style={{ marginBottom: 8, overflow: 'visible' }}>
            <g data-loop="flicker">
              <path d="M12 1c1 7 8 10 8 19a8 8 0 0 1-16 0c0-5 3-7 4-11 1 3 2 4 3 4 0-5 1-8 1-12z" fill="#FF4D2E" />
              <path d="M12 16c1 3 4 4 4 8a4 4 0 0 1-8 0c0-2 1-3 2-5 .5 1 1 1.5 1.5 1.5 0-2 .5-3 .5-4.5z" fill="#C6FF3D" />
            </g>
          </svg>
        </div>
        <span data-fx="up" style={{ fontSize: 26, fontWeight: 500, color: '#9A9AA6', margin: '10px 0' }}>or</span>
        <span data-fx="slam" style={{ fontSize: 84, color: '#FF4D2E', display: 'inline-block', alignSelf: 'flex-start' }}>COPE</span>
      </div>
      <p data-fx="up" className="body" style={{ color: '#D6D6DC' }}>
        Paste a Solana wallet, or connect Phantom. We read every trade you made in 2026, price it with CoinGecko, and tell you the truth.
      </p>
      <div data-fx="up" style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <label htmlFor={id} style={{ fontSize: 12, letterSpacing: '.08em', color: '#9A9AA6' }}>SOLANA WALLET ADDRESS</label>
        <input
          id={id}
          className="wallet-input"
          type="text"
          inputMode="text"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="7xKX...Gp9a"
          value={p.value}
          maxLength={200}
          onChange={(e) => p.onChange(e.target.value)}
          aria-invalid={!!p.error}
          aria-describedby={p.error ? `${id}-err` : undefined}
          disabled={p.busy}
        />
        <div className="or-line" aria-hidden="true"><span>or</span></div>
        <button type="button" className="btn-phantom" onClick={connect} disabled={p.busy || connecting}>
          <svg width="20" height="20" viewBox="0 0 128 128" aria-hidden="true">
            <rect width="128" height="128" rx="28" fill="#AB9FF2" />
            <path d="M55 82c-6 9-16 20-30 20-6 0-12-3-12-13 0-26 35-66 68-66 19 0 26 13 26 29 0 20-13 43-25 43-4 0-6-2-6-6l1-4c-4 7-12 13-19 13-6 0-8-4-8-9l5-7Z" fill="#FFFDF8" />
            <ellipse cx="72" cy="52" rx="5" ry="8" fill="#AB9FF2" />
            <ellipse cx="92" cy="52" rx="5" ry="8" fill="#AB9FF2" />
          </svg>
          {connecting ? 'Waiting for Phantom...' : 'Use my Phantom wallet'}
        </button>
        {phantomNote && <p role="status" style={{ margin: 0, fontSize: 13, color: '#D6D6DC', lineHeight: 1.4 }}>{phantomNote}</p>}
        {p.error && (
          <p id={`${id}-err`} role="alert" style={{ margin: 0, fontSize: 13, color: '#FF8A73', lineHeight: 1.4 }}>{p.error}</p>
        )}
      </div>
      <p data-fx="up" className="kitchen-status" data-state={p.health} role="status" style={{ margin: 0, textAlign: 'center', fontSize: 11, color: '#8A8A96' }}>
        <span className="kitchen-dot" aria-hidden="true" />
        {p.health === 'checking' && 'Lighting the stove...'}
        {p.health === 'ok' && 'Kitchen is open.'}
        {p.health === 'degraded' && 'Kitchen is open, but slow right now.'}
        {p.health === 'down' && "Can't reach the kitchen. Samples still work."}
        {' '}Read only, we never ask for your keys.
      </p>
      <p data-fx="up" style={{ margin: 0, textAlign: 'center', fontSize: 11, color: '#8A8A96' }}>
        Try a sample: <a href="?w=demo-cook">a wallet that cooked</a> · <a href="?w=demo">one that coped</a>
      </p>
    </form>
  );
}

const TAPE = ['BONK', 'WIF', 'JUP', 'POPCAT', 'SOL', 'BOME', 'PYTH', 'MEW'];

export function Scanning({ slow }: { slow: boolean }) {
  return (
    <>
      <svg data-fx="pop" width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
        <g data-loop="spin">
          <circle cx="28" cy="28" r="22" fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="6" />
          <path d="M28 6a22 22 0 0 1 22 22" fill="none" stroke="#C6FF3D" strokeWidth="6" strokeLinecap="round" />
        </g>
      </svg>
      <h1 data-fx="chars" className="display" style={{ margin: 0, fontSize: 44, lineHeight: 1 }}>Scanning your bags</h1>
      <div data-fx="up" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ fontSize: 13 }}>Pulling every 2026 trade and pricing it</div>
        <div style={{ height: 10, borderRadius: 5, background: 'rgba(255,255,255,.25)', overflow: 'hidden' }} role="progressbar" aria-label="Loading your wallet">
          <div className="indeterminate" />
        </div>
      </div>
      <div data-fx="up" style={{ margin: '8px -24px 0', background: '#0B0B0F', padding: '14px 0', overflow: 'hidden', transform: 'rotate(-4deg)' }} aria-hidden="true">
        <div data-loop="tape" style={{ display: 'flex', gap: 28, width: 'max-content', whiteSpace: 'nowrap', fontWeight: 700, fontSize: 16, color: '#C6FF3D' }}>
          {[...TAPE, ...TAPE].map((t, i) => <span key={i} style={{ color: i % 2 ? '#FF4D2E' : undefined }}>{t}</span>)}
        </div>
      </div>
      <div data-fx="cycle" style={{ position: 'relative', minHeight: 52, fontSize: 15, lineHeight: 1.5 }} aria-live="polite">
        <p style={{ position: 'absolute', inset: 0, margin: 0 }}>Counting your rugs...</p>
        <p style={{ position: 'absolute', inset: 0, margin: 0 }}>Asking CoinGecko what your bags are worth now...</p>
        <p style={{ position: 'absolute', inset: 0, margin: 0 }}>Finding the exact top you bought...</p>
        <p style={{ position: 'absolute', inset: 0, margin: 0 }}>Checking if you sold too early. You did.</p>
      </div>
      {slow && (
        <p data-fx="up" style={{ margin: 0, fontSize: 13, lineHeight: 1.5, opacity: 0.85 }}>
          Busy wallet. The first scan can take up to a minute; after that it is cached.
        </p>
      )}
    </>
  );
}

/** No trades in the year (or a wallet CoinGecko has never seen). */
export function EmptyWallet({ w }: { w: Wrap }) {
  const until = new Date(w.dataUntil);
  const sameYear = until.getUTCFullYear() === w.year;
  return (
    <>
      <p data-fx="sweep" className="kicker" style={{ color: '#9A9AA6' }}>SOLANA WRAPPED {w.year}</p>
      <p data-fx="stamp" className="display" style={{ margin: 0, alignSelf: 'flex-start', border: '6px solid #9A9AA6', color: '#9A9AA6', borderRadius: 16, padding: '4px 18px', fontSize: 48, lineHeight: 1, transform: 'rotate(-6deg)' }}>EMPTY</p>
      <h1 data-fx="chars" className="display" style={{ margin: 0, fontSize: 34, lineHeight: 1.1 }}>Nothing to cook.</h1>
      <p data-fx="up" className="body" style={{ color: '#D6D6DC' }}>
        We found no token trades on this wallet in {w.year}
        {sameYear ? ` up to ${until.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}` : ''}.
        No trades, no losses. Honestly, a power move.
      </p>
      <div data-fx="up" className="caveat" style={{ borderColor: 'rgba(255,255,255,.35)', color: '#D6D6DC' }}>
        <span aria-hidden="true" className="caveat-icon">i</span>
        <p style={{ margin: 0 }}>
          We only count swaps (token for token). Plain SOL transfers, NFTs and staking are not trades.
          Trades from the last 24 hours show up tomorrow.
        </p>
      </div>
    </>
  );
}

export const tradesWord = (n: number) => `${fmtInt(n)} ${n === 1 ? 'trade' : 'trades'}`;
