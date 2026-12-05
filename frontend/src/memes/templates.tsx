// Meme layouts. Each one is just a frame: captions and art are passed in from
// memes/config.tsx, so the words can change without touching the layout.
import type { ReactNode } from 'react';

export function MemeKicker({ children = 'A meme, made from your trades' }: { children?: ReactNode }) {
  return <p data-fx="sweep" className="kicker" style={{ color: '#5B5E6B' }}>{children}</p>;
}

/**
 * A fortune cookie slip. The format is borrowed straight from the real thing: a thin
 * strip of paper, one sentence in the middle, lucky numbers printed in red underneath.
 * Everyone knows how to read it, so no drawing is needed: the cookie is the emoji.
 */
export function FortuneMeme(p: { title: ReactNode; fortune: ReactNode; lucky: number[]; caption?: ReactNode }) {
  return (
    <>
      <MemeKicker>Your fortune, baked from your trades</MemeKicker>
      <h1 data-fx="chars" className="display" style={{ margin: 0, fontSize: 30, lineHeight: 1.1 }}>{p.title}</h1>
      <div className="fortune">
        <span data-fx="pop" className="fortune-cookie" aria-hidden="true">🥠</span>
        <div data-fx="growx" data-at=">-0.2" className="fortune-slip">
          <p data-fx="up" data-at=">-0.3" className="fortune-text">{p.fortune}</p>
          <p data-fx="up" className="fortune-lucky">
            Lucky numbers {p.lucky.map((n) => n.toLocaleString('en-US')).join('  ·  ')}
          </p>
        </div>
      </div>
      {p.caption && <p data-fx="up" className="body" style={{ color: '#3A3D48' }}>{p.caption}</p>}
    </>
  );
}
