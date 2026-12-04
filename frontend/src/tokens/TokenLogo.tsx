import { useState } from 'react';
import { useLogo } from './logos';

const BADGE_COLORS = ['#C6FF3D', '#FF4D2E', '#6C4BFF', '#2F5BFF', '#FFD23F', '#3DDC97'];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

interface Props {
  address: string | null | undefined;
  symbol: string | null | undefined;
  size?: number;
  /** A logo URL from the API, if it ever sends one. Wins over the lookup. */
  src?: string | null;
  ring?: string;
}

/**
 * A token's logo, or a lettered badge when there is no logo (unknown token, offline,
 * image 404). Always the same size, so layouts never jump.
 */
export default function TokenLogo({ address, symbol, size = 32, src, ring = '#0B0B0F' }: Props) {
  const looked = useLogo(src ? null : address);
  const url = src ?? looked;
  const [broken, setBroken] = useState<string | null>(null);
  const letters = (symbol || address || '?').replace(/[^A-Za-z0-9]/g, '').slice(0, symbol ? 2 : 1).toUpperCase() || '?';
  const bg = BADGE_COLORS[hash(address || symbol || '') % BADGE_COLORS.length];
  const box = { width: size, height: size, minWidth: size, borderRadius: '50%', boxShadow: `0 0 0 2px ${ring}` };

  if (url && broken !== url) {
    return (
      <img
        src={url}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        crossOrigin="anonymous"
        onError={() => setBroken(url)}
        style={{ ...box, objectFit: 'cover', background: '#16161C', display: 'block' }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={url === undefined ? 'logo-loading' : undefined}
      style={{
        ...box,
        background: bg,
        color: '#0B0B0F',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: "'Bagel Fat One', sans-serif",
        fontWeight: 800,
        fontSize: Math.round(size * (letters.length > 1 ? 0.34 : 0.44)),
        lineHeight: 1,
      }}
    >
      {letters}
    </span>
  );
}
