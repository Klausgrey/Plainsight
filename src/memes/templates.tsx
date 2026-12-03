// Meme layouts. Each one is just a frame: captions and art are passed in from
// memes/config.tsx, so the words can change without touching the layout.
import type { ReactNode } from 'react';
import TokenLogo from '../tokens/TokenLogo';

const card = {
  background: '#FFFFFF',
  border: '2px solid #0B0B0F',
  borderRadius: 20,
  boxShadow: '6px 6px 0 #0B0B0F',
} as const;

export function MemeKicker({ children = 'A MEME, MADE FROM YOUR TRADES' }: { children?: ReactNode }) {
  return <p data-fx="sweep" className="kicker" style={{ color: '#5B5E6B' }}>{children}</p>;
}

/** "Nobody: / Absolutely nobody: / You at 3am:" + art + punchline. */
export function NobodyMeme(p: { setup: string[]; subject: string; art: ReactNode; punchline: string; caption?: ReactNode }) {
  return (
    <>
      <MemeKicker />
      <div data-fx="zoomin" style={{ ...card, padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        {p.setup.map((line) => <p key={line} data-fx="up" style={{ margin: 0, fontSize: 16 }}>{line}</p>)}
        <p data-fx="up" style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{p.subject}</p>
        <div data-fx="pop">{p.art}</div>
        <p data-fx="slam" className="display" style={{ margin: 0, alignSelf: 'center', fontSize: 24, textAlign: 'center' }}>{p.punchline}</p>
      </div>
      {p.caption && <p data-fx="up" className="small" style={{ color: '#3A3D48' }}>{p.caption}</p>}
    </>
  );
}

/** Two stacked panels: what you expected vs what happened, each with a line chart. */
export function ExpectationMeme(p: {
  expected: string;
  reality: ReactNode;
  token?: { address: string; symbol: string | null };
  stamp?: string;
  caption?: ReactNode;
}) {
  const panel = { ...card, borderRadius: 18, padding: 14, boxShadow: '5px 5px 0 #0B0B0F', display: 'flex', flexDirection: 'column', gap: 6 } as const;
  return (
    <>
      <MemeKicker />
      <div data-fx="left" style={panel}>
        <p className="display" style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>{p.expected}</p>
        <svg viewBox="0 0 300 110" width="100%" aria-hidden="true" style={{ display: 'block', height: 'auto' }}>
          <polyline data-fx="draw" data-dur="1" points="0,100 60,90 120,72 180,52 240,28 300,6" fill="none" stroke="#0E9F6E" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <text x="8" y="24" fontFamily="JetBrains Mono, monospace" fontSize="13" fill="#0B0B0F">to the moon</text>
        </svg>
      </div>
      <div data-fx="right" style={panel}>
        <p className="display" style={{ margin: 0, fontSize: 16, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
          {p.token && <TokenLogo address={p.token.address} symbol={p.token.symbol} size={24} />}
          {p.reality}
        </p>
        <svg viewBox="0 0 300 110" width="100%" aria-hidden="true" style={{ display: 'block', height: 'auto' }}>
          <polyline data-fx="draw" data-dur="1.2" points="0,8 40,6 70,20 100,14 140,44 180,38 220,74 260,86 300,104" fill="none" stroke="#E5484D" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <text x="170" y="24" fontFamily="JetBrains Mono, monospace" fontSize="13" fill="#0B0B0F">to the floor</text>
        </svg>
      </div>
      {p.stamp && (
        <p data-fx="stamp" className="display" style={{ margin: '4px 0 0', alignSelf: 'center', border: '4px solid #0B0B0F', borderRadius: 12, padding: '4px 16px', fontSize: 30, color: '#E5484D', transform: 'rotate(-6deg)' }}>
          {p.stamp}
        </p>
      )}
      {p.caption && <p data-fx="up" className="body" style={{ color: '#3A3D48' }}>{p.caption}</p>}
    </>
  );
}

/** Two speech bubbles: what you say vs what the data says. Text only, so it fits any stat. */
export function AlsoMeMeme(p: { me: string; alsoMe: string; meLabel?: string; alsoLabel?: string; caption?: ReactNode }) {
  const bubble = (who: string, text: string, fx: string, tilt: number, bg: string) => (
    <div data-fx={fx} style={{ ...card, background: bg, padding: '16px 18px', transform: `rotate(${tilt}deg)` }}>
      <p style={{ margin: 0, fontSize: 12, letterSpacing: '.12em', fontWeight: 700 }}>{who}</p>
      <p className="display" style={{ margin: '6px 0 0', fontSize: 22, lineHeight: 1.2 }}>{text}</p>
    </div>
  );
  return (
    <>
      <MemeKicker />
      {bubble(p.meLabel ?? 'ME', p.me, 'left', -2, '#FFFFFF')}
      {bubble(p.alsoLabel ?? 'ALSO ME', p.alsoMe, 'right', 2, '#C6FF3D')}
      {p.caption && <p data-fx="up" className="body" style={{ color: '#3A3D48' }}>{p.caption}</p>}
    </>
  );
}

/** The tired coin staring at a phone, from the design. */
export function CoinAtNightArt({ clock }: { clock: string }) {
  return (
    <svg viewBox="0 0 300 190" width="100%" role="img" aria-label="A tired cartoon coin with bloodshot eyes staring at a glowing phone late at night" style={{ display: 'block', height: 'auto' }}>
      <path d="M262 18a24 24 0 1 0 20 36a19 19 0 1 1 -20 -36z" fill="#FFD23F" stroke="#0B0B0F" strokeWidth="3" />
      <text x="8" y="30" fontFamily="JetBrains Mono, monospace" fontSize="16" fontWeight="700" fill="#0B0B0F">{clock}</text>
      <circle cx="122" cy="108" r="68" fill="#FFD23F" stroke="#0B0B0F" strokeWidth="5" />
      <circle cx="122" cy="108" r="52" fill="none" stroke="#0B0B0F" strokeWidth="2" strokeDasharray="4 6" />
      <circle cx="100" cy="95" r="15" fill="#FFFFFF" stroke="#0B0B0F" strokeWidth="3" />
      <circle cx="144" cy="95" r="15" fill="#FFFFFF" stroke="#0B0B0F" strokeWidth="3" />
      <path d="M88 93l6 2M90 103l7-3M156 93l-6 2M154 103l-7-3" stroke="#E5484D" strokeWidth="2" strokeLinecap="round" />
      <circle cx="105" cy="97" r="5" fill="#0B0B0F" />
      <circle cx="149" cy="97" r="5" fill="#0B0B0F" />
      <path d="M87 115q13 7 26 0M131 115q13 7 26 0" fill="none" stroke="#0B0B0F" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M110 136h24" stroke="#0B0B0F" strokeWidth="4" strokeLinecap="round" />
      <path d="M182 124q16 4 18 24" fill="none" stroke="#0B0B0F" strokeWidth="5" strokeLinecap="round" />
      <rect x="200" y="100" width="44" height="76" rx="8" fill="#0B0B0F" />
      <rect x="206" y="108" width="32" height="56" rx="3" fill="#C6FF3D" />
      <path d="M210 150l8-10 6 5 10-16" fill="none" stroke="#0B0B0F" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M198 112L170 102M198 126L172 120" stroke="#C6FF3D" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
