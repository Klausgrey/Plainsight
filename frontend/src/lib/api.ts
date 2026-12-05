import type { Wrap } from '../types';
import { DEMO_WRAP, DEMO_FRIEND_WRAP, DEMO_THIN_WRAP, DEMO_COOK_WRAP } from './demo';
import { normalizeWrap } from './normalize';

// Where the backend lives. localhost is only a fallback while developing: a deployed site
// must never call it (browsers ask the visitor for local-network access when it does).
// Set VITE_API_URL in Vercel to the Render URL.
const API_URL = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:3000' : '')).replace(/\/$/, '');
if (!API_URL && !import.meta.env.DEV) console.error('VITE_API_URL is not set: real wallets will not load. Samples still work.');

// Same rule as the backend route: base58, 32 to 44 characters.
export const SOLANA_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export const DEMO_ADDRESS = 'demo';

export class WrapError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'WrapError';
    this.status = status;
  }
}

// The backend can take a while on a cold Render instance or a busy wallet.
const TIMEOUT_MS = 120_000;
const UNREADABLE = "The server sent something we couldn't read. Try again.";

export async function fetchWrap(address: string, signal?: AbortSignal): Promise<Wrap> {
  if (address === DEMO_ADDRESS) return normalizeWrap(DEMO_WRAP, address);
  if (address === `${DEMO_ADDRESS}-friend`) return normalizeWrap(DEMO_FRIEND_WRAP, address);
  if (address === `${DEMO_ADDRESS}-cook`) return normalizeWrap(DEMO_COOK_WRAP, address);
  if (address === `${DEMO_ADDRESS}-thin`) return normalizeWrap(DEMO_THIN_WRAP, address);
  if (address === `${DEMO_ADDRESS}-empty`) return normalizeWrap({ wallet: address, empty: true }, address);

  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;

  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/wrap/${encodeURIComponent(address)}`, { signal: combined });
  } catch (err) {
    if (signal?.aborted) throw err;
    if (timeout.aborted) throw new WrapError('That took too long. Try again in a minute.', 0);
    throw new WrapError("Couldn't reach the server. Check your connection and try again.", 0);
  }

  const body = await res.json().catch(() => null);
  if (res.status === 429) {
    // The RateLimit header (draft-7) says when the window resets: "limit=20, remaining=0, reset=312".
    const reset = Number(/reset=(\d+)/.exec(res.headers.get('RateLimit') ?? '')?.[1]);
    const mins = Number.isFinite(reset) && reset > 0 ? Math.max(1, Math.ceil(reset / 60)) : null;
    throw new WrapError(mins ? `Too many lookups from your network. Try again in ${mins} minute${mins === 1 ? '' : 's'}.` : fallbackMessage(429), 429);
  }
  if (!res.ok) {
    const message = (body && typeof body.error === 'string' && body.error) || fallbackMessage(res.status);
    throw new WrapError(message, res.status);
  }
  if (!body || typeof body !== 'object') throw new WrapError(UNREADABLE, res.status);
  const wrap = normalizeWrap(body, address);
  // The story screens need these four for any wallet with trades. Without them, say so
  // here instead of breaking halfway through the story.
  if (!wrap.empty && !(wrap.pnl && wrap.ladder && wrap.verdict && wrap.traderType)) throw new WrapError(UNREADABLE, res.status);
  return wrap;
}

export type ServerHealth = 'ok' | 'degraded' | 'down';

/**
 * GET /api/health. Called when the app opens: it tells us whether the kitchen is open,
 * and it wakes a sleeping Render instance before anyone presses Cook me.
 */
export async function checkHealth(signal?: AbortSignal): Promise<ServerHealth> {
  try {
    const timeout = AbortSignal.timeout(60_000); // a cold Render start can take ~50s
    const res = await fetch(`${API_URL}/api/health`, { signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
    if (res.ok) return 'ok';
    return res.status === 503 ? 'degraded' : 'down';
  } catch {
    return 'down';
  }
}

function fallbackMessage(status: number) {
  if (status === 400) return "That's not a Solana wallet address.";
  if (status === 429) return 'Too many requests. Try again in a few minutes.';
  if (status === 502 || status === 503) return 'Our price data provider is busy. Try again in a minute.';
  return 'Something went wrong on our side. Try again.';
}
