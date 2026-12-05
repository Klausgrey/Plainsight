const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export const fmtInt = (n: number) => whole.format(Math.round(n));

/** $48.9K style. Sign in front: -$4.2K. */
export function fmtUsdCompact(n: number) {
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  return `${sign}$${abs < 1000 ? whole.format(abs) : compact.format(abs)}`;
}

// Round half away from zero, then take the sign from the rounded value: -0.4 is "$0", not "-$0".
const roundWhole = (n: number) => Math.sign(n) * Math.round(Math.abs(n));
const signOf = (r: number, signed: boolean) => (r < 0 ? '-' : signed && r > 0 ? '+' : '');

/** $1,880 style, with explicit sign when asked. */
export function fmtUsd(n: number, { signed = false } = {}) {
  const r = roundWhole(n);
  return `${signOf(r, signed)}$${whole.format(Math.abs(r))}`;
}

export function fmtPct(n: number, { signed = true } = {}) {
  const r = roundWhole(n);
  return `${signOf(r, signed)}${whole.format(Math.abs(r))}%`;
}

export function fmtDays(d: number | null) {
  if (d === null) return null;
  if (d < 1) {
    const h = Math.max(1, Math.round(d * 24));
    return `${h} hour${h === 1 ? '' : 's'}`;
  }
  const r = d < 10 ? Math.round(d * 10) / 10 : Math.round(d);
  return `${r} day${r === 1 ? '' : 's'}`;
}

/** 3 -> "3am", 15 -> "3pm", 0 -> "midnight". */
export function fmtHour(h: number) {
  if (h === 0) return 'midnight';
  if (h === 12) return 'noon';
  return h < 12 ? `${h}am` : `${h - 12}pm`;
}

export const shortAddress = (a: string) => (a.length > 10 ? `${a.slice(0, 4)}...${a.slice(-4)}` : a);

/** A token's display name: its symbol, or a short mint address when CoinGecko had none. */
export const tokenName = (t: { symbol: string | null; address: string }) =>
  t.symbol ? t.symbol.toUpperCase() : shortAddress(t.address);
