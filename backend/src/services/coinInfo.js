// One coin in detail, for the Plainsight coin page and "Look up a token".
//   coinInfo(id):        a coin CoinGecko lists (its id, e.g. "bonk"), plus everything tokenInfo gives
//   tokenInfo(address):  any Solana token by its address, listed or not
// Answers are plain facts. Nothing here judges whether a coin is safe or worth buying.
// Each answer costs 3 to 5 CoinGecko calls, so it is kept for 10 minutes and shared by everyone.
import { cgGet, CoinGeckoError } from './coingecko.js';

const TTL_MS = 10 * 60 * 1000;
const MAX_ENTRIES = 500;
const cache = new Map(); // key -> { at, value: Promise }

function cached(key, make) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;
  // The promise is stored, so people asking for the same coin at the same moment share one set of calls.
  const value = make().catch((err) => { cache.delete(key); throw err; });
  cache.set(key, { at: Date.now(), value });
  if (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value);
  return value;
}

const num = (x) => (x == null || x === '' || !Number.isFinite(+x) ? null : +x);
const round2 = (x) => (x == null ? null : Math.round(x * 100) / 100);
const httpsUrl = (u) => (typeof u === 'string' && /^https:\/\/[^\s"'<>`\\]+$/.test(u) ? u : null);
const handle = (h, re) => (typeof h === 'string' && re.test(h) ? h : null);
// CoinGecko descriptions are HTML written by each coin's makers: keep the words only.
const plain = (html) => String(html || '')
  .replace(/<[^>]*>/g, '')
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&#x27;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
  .replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n')
  .trim().slice(0, 2000);

function links({ web, x, tg }) {
  const out = {};
  const w = (web || []).map(httpsUrl).find(Boolean);
  if (w) out.web = w;
  const xh = handle(x, /^[A-Za-z0-9_]{1,15}$/);
  if (xh) out.x = `https://x.com/${xh}`;
  const th = handle(tg, /^[A-Za-z0-9_]{3,64}$/);
  if (th) out.tg = `https://t.me/${th}`;
  return out;
}

// Where a pump.fun coin is in its life. pump.fun coins start on a "bonding curve" (dex id pump-fun)
// and graduate to a real market (PumpSwap now, Raydium before March 2025) once enough people buy.
function graduation(address, pools) {
  // A PumpSwap pool counts too: once a coin graduates, its pump.fun curve drops out of the top pools.
  const madeOnPump = address.endsWith('pump') || pools.some((p) => p.dex === 'pump-fun' || p.dex === 'pumpswap');
  if (!madeOnPump) return null;
  const moved = pools
    .filter((p) => p.dex !== 'pump-fun' && /^(pumpswap|raydium)/.test(p.dex || ''))
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))[0];
  return moved ? { done: true, to: moved.dex, at: moved.at } : { done: false };
}

const pool = (p) => {
  const a = p.attributes || {};
  return {
    address: a.address,
    dex: p.relationships?.dex?.data?.id || null,
    at: a.pool_created_at || null,
    liq: num(a.reserve_in_usd),
    v: num(a.volume_usd?.h24),
    ch1: round2(num(a.price_change_percentage?.h1)),
    ch: round2(num(a.price_change_percentage?.h24)),
    buys: num(a.transactions?.h24?.buys) ?? 0,
    sells: num(a.transactions?.h24?.sells) ?? 0,
  };
};

// The price line: every 4 hours over the last week, or every 15 minutes for a coin under 2 days old.
async function priceLine(poolAddress, first) {
  const young = first && Date.now() - Date.parse(first) < 2 * 24 * 3600e3;
  const [frame, aggregate, limit] = young ? ['minute', 15, 96] : ['hour', 4, 42];
  const r = await cgGet(`/onchain/networks/solana/pools/${poolAddress}/ohlcv/${frame}`, { aggregate, limit, currency: 'usd', token: 'base' });
  const list = r?.data?.attributes?.ohlcv_list || [];
  const points = list.map((row) => [row[0] * 1000, num(row[4])]).filter(([, c]) => c != null).reverse(); // oldest first
  return { every: young ? '15 minutes' : '4 hours', points };
}

export function tokenInfo(address) {
  return cached(`t:${address}`, async () => {
    const [t, info] = await Promise.all([
      cgGet(`/onchain/networks/solana/tokens/${address}`, { include: 'top_pools' }),
      // The extra facts are a bonus: a missing page there must not hide the token.
      cgGet(`/onchain/networks/solana/tokens/${address}/info`).catch((e) => { if (e.status === 404) return null; throw e; }),
    ]);
    const a = t?.data?.attributes || {};
    const i = info?.data?.attributes || {};
    const pools = (t.included || []).filter((x) => x.type === 'pool').map(pool).sort((x, y) => (y.liq ?? 0) - (x.liq ?? 0));
    const main = pools[0] || null;
    const first = pools.map((p) => p.at).filter(Boolean).sort()[0] || null;
    const holders = i.holders?.count ? {
      count: num(i.holders.count),
      top10: num(i.holders.distribution_percentage?.top_10),
    } : null;
    let chart = null;
    if (main?.address) chart = await priceLine(main.address, first).catch(() => null);
    const img = httpsUrl(i.image_url) || httpsUrl(a.image_url);
    return {
      address,
      name: a.name || i.name || null,
      symbol: (a.symbol || i.symbol || '').toUpperCase() || null,
      img: img && !img.includes('missing') ? img : null,
      cgId: a.coingecko_coin_id || i.coingecko_coin_id || null,
      price: num(a.price_usd),
      mc: num(a.market_cap_usd),
      fdv: num(a.fdv_usd),
      // Brand-new tokens have no total yet: add up their pools instead.
      liq: num(a.total_reserve_in_usd) ?? (pools.length ? pools.reduce((s, p) => s + (p.liq ?? 0), 0) : null),
      v24: num(a.volume_usd?.h24),
      ch1: main?.ch1 ?? null,
      ch24: main?.ch ?? null,
      buys: main?.buys ?? null,
      sells: main?.sells ?? null,
      desc: plain(i.description) || null,
      links: links({ web: i.websites, x: i.twitter_handle, tg: i.telegram_handle }),
      holders,
      first,
      grad: graduation(address, pools),
      pools: pools.slice(0, 3),
      chart,
    };
  });
}

export function coinInfo(id) {
  return cached(`c:${id}`, async () => {
    const c = await cgGet(`/coins/${id}`, { localization: false, tickers: false, market_data: false, community_data: false, developer_data: false, sparkline: false });
    const address = c.platforms?.solana || c.detail_platforms?.solana?.contract_address || null;
    let token = null;
    if (address && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address)) {
      token = await tokenInfo(address).catch((e) => { if (e instanceof CoinGeckoError && e.status !== 429) return null; throw e; });
    }
    const l = c.links || {};
    return {
      id: c.id,
      name: c.name,
      symbol: (c.symbol || '').toUpperCase(),
      desc: plain(c.description?.en) || token?.desc || null,
      cats: (c.categories || []).filter((x) => typeof x === 'string').slice(0, 8),
      links: { ...token?.links, ...links({ web: l.homepage, x: l.twitter_screen_name, tg: l.telegram_channel_identifier }) },
      address,
      since: c.genesis_date || null,
      watchers: num(c.watchlist_portfolio_users),
      token,
    };
  });
}
