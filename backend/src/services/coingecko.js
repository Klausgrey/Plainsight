// All CoinGecko Pro API calls live here. The API key is only ever placed in the
// request header: it must never be logged, put in an error message or sent to the client.

const BASE_URL = 'https://pro-api.coingecko.com/api/v3';
const NETWORK = 'solana';
const PER_PAGE = 300;
const MAX_RETRIES = 3;
const REQUEST_TIMEOUT_MS = 20_000;
const TRADE_WINDOW_DAYS = 30; // the trades endpoint allows at most 30 days per call
const MAX_PNL_PAGES = 10; // safety cap: 3,000 tokens
// Safety cap: 2,400 trades per 30 days (80 a day, about 31,000 a year), so a busy wallet costs
// at most about 105 trade calls instead of about 650. A person never gets near it; a bot
// does, and it used to take over 200 seconds (the host gave up with a 502) and a big share of
// the CoinGecko quota. The PnL cap above is sequential, so it is kept low for the same reason.
const MAX_TRADE_PAGES_PER_WINDOW = 8;
const PRICE_BATCH_SIZE = 100; // max addresses per token_price call on the Analyst plan
const DAY_MS = 24 * 60 * 60 * 1000;

export class CoinGeckoError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'CoinGeckoError';
    this.status = status;
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function apiKey() {
  const key = process.env.COINGECKO_API_KEY;
  if (!key) throw new CoinGeckoError('COINGECKO_API_KEY is not set', 500);
  return key;
}

// Low level GET. `path` must not contain the key (it never does: the key goes in a header).
export async function cgGet(path, params = {}) {
  const url = new URL(BASE_URL + path);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
  }

  // Outside the retry loop: a missing key is a setup error, not something a retry can fix.
  const key = apiKey();
  for (let attempt = 0; ; attempt++) {
    let res;
    try {
      res = await fetch(url, {
        headers: { accept: 'application/json', 'x-cg-pro-api-key': key },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (err) {
      if (attempt < MAX_RETRIES) {
        await sleep(1000 * 2 ** attempt);
        continue;
      }
      throw new CoinGeckoError(`CoinGecko request to ${path} failed: ${err.name}`, 502);
    }

    if ((res.status === 429 || res.status >= 500) && attempt < MAX_RETRIES) {
      // Busy or a passing server error. Growing delay: 1s, 2s, 4s (or Retry-After if longer).
      const retryAfter = Number(res.headers.get('retry-after'));
      const backoff = 1000 * 2 ** attempt;
      await sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? Math.max(retryAfter * 1000, backoff) : backoff);
      continue;
    }

    if (!res.ok) {
      // Read the body only for a short, safe summary; it never contains our key.
      const body = (await res.text().catch(() => '')).slice(0, 200);
      throw new CoinGeckoError(`CoinGecko ${res.status} on ${path}: ${body}`, res.status);
    }
    return res.json();
  }
}

// ---------- 1. Wallet PnL (all pages) ----------

export async function fetchWalletPnlPage(address, page = 1) {
  return cgGet(`/onchain/wallets/${address}/pnl`, { networks: NETWORK, per_page: PER_PAGE, page });
}

export async function fetchWalletPnl(address) {
  let totals = null;
  const tokenStats = [];

  for (let page = 1; page <= MAX_PNL_PAGES; page++) {
    let json;
    try {
      json = await fetchWalletPnlPage(address, page);
    } catch (err) {
      // A wallet CoinGecko has never seen: treat as no PnL rather than failing the wrap.
      if (err instanceof CoinGeckoError && err.status === 404 && page === 1) break;
      throw err;
    }
    const attrs = json?.data?.attributes ?? {};
    if (!totals) {
      totals = {
        totalRealizedPnlUsd: attrs.total_realized_pnl_usd,
        totalUnrealizedPnlUsd: attrs.total_unrealized_pnl_usd,
        totalTokens: attrs.total_tokens,
      };
    }
    const stats = Array.isArray(attrs.token_stats) ? attrs.token_stats : [];
    tokenStats.push(...stats);
    if (stats.length < PER_PAGE) break;
  }

  return {
    totalRealizedPnlUsd: totals?.totalRealizedPnlUsd ?? '0',
    totalUnrealizedPnlUsd: totals?.totalUnrealizedPnlUsd ?? '0',
    totalTokens: totals?.totalTokens ?? 0,
    tokenStats,
  };
}

// ---------- 2. Wallet trades (30 day windows, cursor pagination) ----------

// CoinGecko recommends ISO strings; minute precision "YYYY-MM-DDTHH:MM".
const isoMinute = (ms) => new Date(ms).toISOString().slice(0, 16);

export async function fetchTradesPage(address, fromMs, toMs, cursor) {
  return cgGet(`/onchain/networks/${NETWORK}/wallets/${address}/trades`, {
    from: isoMinute(fromMs),
    to: isoMinute(toMs),
    per_page: PER_PAGE,
    cursor,
  });
}

async function fetchTradesWindow(address, fromMs, toMs) {
  const trades = [];
  let cursor;
  for (let page = 0; page < MAX_TRADE_PAGES_PER_WINDOW; page++) {
    let json;
    try {
      json = await fetchTradesPage(address, fromMs, toMs, cursor);
    } catch (err) {
      if (err instanceof CoinGeckoError && err.status === 404) break;
      throw err;
    }
    if (Array.isArray(json?.data)) trades.push(...json.data);
    cursor = json?.meta?.next_cursor;
    if (!cursor) break;
    if (page === MAX_TRADE_PAGES_PER_WINDOW - 1) console.warn(`Trade cap reached for ${address.slice(0, 6)}…: some trades left out`);
  }
  return trades;
}

export function tradeWindows(fromMs, toMs) {
  const windows = [];
  for (let start = fromMs; start < toMs; start += TRADE_WINDOW_DAYS * DAY_MS) {
    windows.push([start, Math.min(start + TRADE_WINDOW_DAYS * DAY_MS, toMs)]);
  }
  return windows;
}

// Every trade from `fromMs` until `toMs`, de-duplicated by trade id (windows share an edge minute).
export async function fetchWalletTrades(address, fromMs, toMs, concurrency = 4) {
  const windows = tradeWindows(fromMs, toMs);
  const results = new Array(windows.length);
  let next = 0;

  async function worker() {
    while (next < windows.length) {
      const i = next++;
      results[i] = await fetchTradesWindow(address, windows[i][0], windows[i][1]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, windows.length) }, worker));

  const byId = new Map();
  for (const trade of results.flat()) {
    const key = trade.id ?? `${trade.attributes?.tx_hash}:${trade.attributes?.from_token_address}:${trade.attributes?.to_token_address}`;
    byId.set(key, trade);
  }
  return [...byId.values()];
}

// ---------- 3. Current token prices by address ----------

// Returns { [address]: priceUsd(number) } for the addresses CoinGecko knows.
export async function fetchTokenPrices(addresses) {
  const unique = [...new Set(addresses)].filter(Boolean);
  const prices = {};
  for (let i = 0; i < unique.length; i += PRICE_BATCH_SIZE) {
    const batch = unique.slice(i, i + PRICE_BATCH_SIZE);
    const json = await cgGet(`/onchain/simple/networks/${NETWORK}/token_price/${batch.join(',')}`);
    const map = json?.data?.attributes?.token_prices ?? {};
    for (const [addr, price] of Object.entries(map)) {
      const n = Number(price);
      if (price !== null && Number.isFinite(n)) prices[addr] = n;
    }
  }
  return prices;
}

// ---------- 5. Token logos (tokens/multi) ----------

const LOGO_BATCH_SIZE = 30; // addresses per tokens/multi call

// address -> logo URL, for the coins a wrap shows. Missing or placeholder images are left out.
// Logos are cosmetic: a failed batch is skipped, never thrown.
export async function fetchTokenLogos(addresses) {
  const unique = [...new Set(addresses)].filter(Boolean);
  const logos = {};
  const batches = [];
  for (let i = 0; i < unique.length; i += LOGO_BATCH_SIZE) batches.push(unique.slice(i, i + LOGO_BATCH_SIZE));
  await Promise.all(
    batches.map(async (batch) => {
      try {
        const json = await cgGet(`/onchain/networks/${NETWORK}/tokens/multi/${batch.join(',')}`);
        for (const item of json?.data ?? []) {
          const a = item?.attributes;
          const url = typeof a?.image_url === 'string' ? a.image_url : '';
          if (a?.address && url.startsWith('https://') && !url.includes('missing')) logos[a.address] = url;
        }
      } catch {
        /* skip this batch: the frontend shows a lettered badge instead */
      }
    }),
  );
  return logos;
}
