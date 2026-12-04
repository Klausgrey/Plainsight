// Token logos by Solana mint address.
//
// The backend sends mint addresses but no images, so logos come from GeckoTerminal
// (CoinGecko's free on-chain API, no key needed, CORS open). One batched request per
// set of tokens, cached for the session. Every failure falls back to a lettered badge,
// so a logo can never break a screen.
//
// The backend now sends `logos` (from CoinGecko Pro's tokens/multi) with each wrap; those
// are seeded into the cache by seedLogos, so this public lookup only runs for tokens the
// backend had no logo for (older cached wraps, say).
import { useEffect, useState } from 'react';

const ENDPOINT = 'https://api.geckoterminal.com/api/v2/networks/solana/tokens/multi/';
const BATCH = 30; // GeckoTerminal's max addresses per call
const STORAGE_KEY = 'coc.logos.v1';

// address -> url, or null when we asked and there is none
const cache = new Map<string, string | null>(Object.entries(readStorage()));
const inFlight = new Map<string, Promise<void>>();

// Well known mints that never need a network call.
const BUILT_IN: Record<string, string> = {
  So11111111111111111111111111111111111111112: 'https://assets.coingecko.com/coins/images/4128/small/solana.png',
};

function readStorage(): Record<string, string | null> {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

function writeStorage() {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(cache)));
  } catch {
    /* storage full or blocked: the in-memory cache still works */
  }
}

async function loadBatch(addresses: string[]) {
  try {
    const res = await fetch(ENDPOINT + addresses.join(','), {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(String(res.status));
    const json = await res.json();
    const found = new Map<string, string>();
    for (const item of Array.isArray(json?.data) ? json.data : []) {
      const a = item?.attributes;
      const url = typeof a?.image_url === 'string' ? a.image_url : '';
      if (a?.address && url.startsWith('https://') && !url.includes('missing')) found.set(a.address, url);
    }
    for (const addr of addresses) cache.set(addr, found.get(addr) ?? null);
    writeStorage();
  } catch {
    // Network or rate limit: remember nothing, so a later screen can try again.
  }
}

/** Logos the backend already found: no network call needed for these. */
export function seedLogos(logos: Record<string, string>) {
  for (const [addr, url] of Object.entries(logos)) {
    if (typeof url === 'string' && url.startsWith('https://')) cache.set(addr, url);
  }
  writeStorage();
}

export function prefetchLogos(addresses: (string | null | undefined)[]) {
  const todo = [...new Set(addresses.filter((a): a is string => !!a))].filter(
    (a) => !BUILT_IN[a] && !cache.has(a) && !inFlight.has(a),
  );
  const jobs: Promise<void>[] = [];
  for (let i = 0; i < todo.length; i += BATCH) {
    const batch = todo.slice(i, i + BATCH);
    const job = loadBatch(batch).finally(() => batch.forEach((a) => inFlight.delete(a)));
    batch.forEach((a) => inFlight.set(a, job));
    jobs.push(job);
  }
  return Promise.all(jobs);
}

/** The logo URL for a mint: undefined while loading, null when there is none. */
export function useLogo(address: string | null | undefined): string | null | undefined {
  const known = () => (!address ? null : BUILT_IN[address] ?? cache.get(address));
  const [url, setUrl] = useState(known);
  useEffect(() => {
    let live = true;
    setUrl(known());
    if (address && !BUILT_IN[address] && !cache.has(address)) {
      prefetchLogos([address]);
      inFlight.get(address)?.then(() => live && setUrl(cache.get(address) ?? null));
    }
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address]);
  return url;
}
