// Meme layouts. Each one is just a frame: captions and art are passed in from
// memes/config.tsx, so the words can change without touching the layout.
import type { ReactNode } from 'react';
import TokenLogo from '../tokens/TokenLogo';

export function MemeKicker({ children = 'A MEME, MADE FROM YOUR TRADES' }: { children?: ReactNode }) {
  return <p data-fx="sweep" className="kicker" style={{ color: '#5B5E6B' }}>{children}</p>;
}

/**
 * Expectation vs reality, the classic side-by-side split. Read order:
 *   headline (what happened) -> the two panels (the joke) -> one strip of real numbers.
 * The lines are illustrations; the numbers under them are the real ones.
 */
export function ExpectationMeme(p: {
  title: ReactNode;
  token?: { address: string; symbol: string | null };
  stamp: string;
  stats: { label: string; value: string }[];
}) {
  const side = (label: ReactNode, line: string, color: string, words: string, fx: string, stamp?: string) => (
    <div data-fx={fx} className="xr-side">
      <p className="xr-label">{label}</p>
      <div className="xr-chart">
        <svg viewBox="0 0 140 90" width="100%" aria-hidden="true" preserveAspectRatio="none">
          <polyline data-fx="draw" data-dur="0.9" points={line} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {stamp && <span data-fx="stamp" className="xr-stamp display">{stamp}</span>}
      </div>
      <p className="xr-words display" style={{ color }}>{words}</p>
    </div>
  );
  return (
    <>
      <MemeKicker>EXPECTATION VS REALITY</MemeKicker>
      <h1 data-fx="chars" className="display" style={{ margin: 0, fontSize: 30, lineHeight: 1.1 }}>{p.title}</h1>
      <div data-fx="up" className="xr-card">
        {side('EXPECTATION', '4,84 35,74 70,56 105,32 136,8', '#0E9F6E', 'To the moon', 'left')}
        {side(
          <>{p.token && <TokenLogo address={p.token.address} symbol={p.token.symbol} size={16} />}REALITY</>,
          '4,10 25,8 45,26 65,20 90,50 110,62 136,84', '#E5484D', 'To the floor', 'right', p.stamp,
        )}
      </div>
      <div data-fx="upkids" data-at=">-0.1" className="xr-stats">
        {p.stats.map((x) => (
          <div key={x.label}>
            <span className="k-label">{x.label}</span>
            <span className="display">{x.value}</span>
          </div>
        ))}
      </div>
    </>
  );
}

/**
 * What you say vs what the wallet says, as a text thread: the format everyone reads
 * without thinking (left grey = you, right colour = the reply). Read order:
 *   headline -> the thread (the joke) -> a strip of real numbers -> one punchline.
 */
export function ChatMeme(p: {
  title: ReactNode;
  you: string;
  reply: string;
  replyFrom: string;
  stats: { label: string; value: string }[];
  caption?: ReactNode;
}) {
  return (
    <>
      <MemeKicker>WHAT YOU SAY VS WHAT YOUR WALLET SAYS</MemeKicker>
      <h1 data-fx="chars" className="display" style={{ margin: 0, fontSize: 30, lineHeight: 1.1 }}>{p.title}</h1>
      <div data-fx="up" className="chat">
        <div data-fx="left" className="chat-msg chat-you">
          <span className="chat-from">YOU</span>
          {p.you}
        </div>
        <div data-fx="right" data-at=">0.2" className="chat-msg chat-reply">
          <span className="chat-from">{p.replyFrom}</span>
          {p.reply}
        </div>
        <span data-fx="up" className="chat-seen">Seen</span>
      </div>
      <div data-fx="upkids" data-at=">-0.1" className="xr-stats">
        {p.stats.map((x) => (
          <div key={x.label}>
            <span className="k-label">{x.label}</span>
            <span className="display">{x.value}</span>
          </div>
        ))}
      </div>
      {p.caption && <p data-fx="up" className="body" style={{ margin: 0, fontWeight: 700, color: '#0B0B0F' }}>{p.caption}</p>}
    </>
  );
}

/**
 * A fortune cookie slip. The format is borrowed straight from the real thing: a thin
 * strip of paper, one sentence in the middle, lucky numbers printed in red underneath.
 * Everyone knows how to read it, so no drawing is needed: the cookie is the emoji.
 */
export function FortuneMeme(p: { title: ReactNode; fortune: ReactNode; lucky: number[]; caption?: ReactNode }) {
  return (
    <>
      <MemeKicker>YOUR FORTUNE, BAKED FROM YOUR TRADES</MemeKicker>
      <h1 data-fx="chars" className="display" style={{ margin: 0, fontSize: 30, lineHeight: 1.1 }}>{p.title}</h1>
      <div className="fortune">
        <span data-fx="pop" className="fortune-cookie" aria-hidden="true">🥠</span>
        <div data-fx="growx" data-at=">-0.2" className="fortune-slip">
          <p data-fx="up" data-at=">-0.3" className="fortune-text">{p.fortune}</p>
          <p data-fx="up" className="fortune-lucky">
            LUCKY NUMBERS {p.lucky.map((n) => n.toLocaleString('en-US')).join('  ·  ')}
          </p>
        </div>
      </div>
      {p.caption && <p data-fx="up" className="body" style={{ color: '#3A3D48' }}>{p.caption}</p>}
    </>
  );
}
