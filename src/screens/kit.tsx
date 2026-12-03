// The layout kit every story screen is built from, so they all read the same way as the
// share card. Top to bottom, and in the order they animate in:
//
//   Kicker    what this screen is (small caps)
//   Headline  what it means about you (big type, the line people remember)
//   Panel     a dark card holding the data:
//     Hero      one number, big, in the accent colour, counting up
//     Stats     2 to 4 supporting numbers, each with a label
//   Chips     rank or reward
//   (Bubble)  the punchline, last
//   (Caveat)  small print, at the bottom
//
// Beats run biggest to smallest: headline, panel, hero count, stats, chips. One thing
// lands at a time so the eye always knows where to look.
import type { ReactNode } from 'react';
import TokenLogo from '../tokens/TokenLogo';

export function Kicker({ children, color }: { children: ReactNode; color?: string }) {
  return <p data-fx="sweep" className="kicker" style={{ color }}>{children}</p>;
}

export function Headline({ children, size = 34, color }: { children: ReactNode; size?: number; color?: string }) {
  return <h1 data-fx="chars" className="display k-headline" style={{ fontSize: size, color }}>{children}</h1>;
}

export function Panel({ children }: { children: ReactNode }) {
  return <div data-fx="up" data-at=">-0.25" className="k-panel">{children}</div>;
}

export function Label({ children }: { children: ReactNode }) {
  return <span className="k-label">{children}</span>;
}

/** The one number this screen is about. Pass `to` to count up to it, or `text` for a fixed value. */
export function Hero(p: {
  label: ReactNode;
  to?: number;
  format?: 'int' | 'usd' | 'usds';
  text?: string;
  prefix?: string;
  suffix?: string;
  color?: string;
  size?: number;
  logo?: { address: string; symbol: string | null } | null;
  aside?: ReactNode;
}) {
  return (
    <div className="k-hero">
      <Label>{p.label}</Label>
      <div className="k-hero-row display" style={{ color: p.color ?? '#C6FF3D', fontSize: p.size ?? 54 }}>
        {p.logo && <TokenLogo address={p.logo.address} symbol={p.logo.symbol} size={40} ring="#0B0B0F" />}
        <span>
          {p.prefix}
          {p.to !== undefined ? (
            <span data-fx="count" data-to={p.to} data-format={p.format ?? 'int'} data-dur="1.3" data-at="<0.1">{p.to}</span>
          ) : (
            <span data-fx="pop" data-at="<0.15">{p.text}</span>
          )}
          {p.suffix && <span style={{ fontSize: '0.5em' }}>{p.suffix}</span>}
        </span>
        {p.aside}
      </div>
    </div>
  );
}

export interface StatItem {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  tone?: string;
}

export function Stats({ items, cols }: { items: StatItem[]; cols?: number }) {
  const n = cols ?? (items.length === 4 ? 2 : items.length);
  return (
    <div data-fx="upkids" data-at=">-0.9" className="k-stats" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
      {items.map((s) => (
        <div key={s.label} className="k-stat">
          <Label>{s.label}</Label>
          <span className="display" style={{ color: s.tone }}>{s.value}</span>
          {s.note && <small>{s.note}</small>}
        </div>
      ))}
    </div>
  );
}

export function Chips({ items }: { items: (string | null | false | undefined)[] }) {
  const list = items.filter((c): c is string => !!c);
  if (!list.length) return null;
  return (
    <div data-fx="popkids" data-at=">-0.1" className="k-chips">
      {list.map((c) => <span key={c} className="k-chip">{c}</span>)}
    </div>
  );
}
