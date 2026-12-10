// Today's Solana meme coin market, for the Plainsight dashboard and landing page.
// One snapshot is about 22 CoinGecko calls, so it is cached and refreshed only when someone
// asks and the copy is over 5 minutes old (a timer would spend ~16,000 calls a day unseen).
import { cgGet } from './coingecko.js';

const MAX_AGE_MS = 5 * 60 * 1000;
const round2 = (x) => (x == null ? null : Math.round(x * 100) / 100);

const THEMES = [['dog-themed-coins', 'Dogs'], ['cat-themed-coins', 'Cats'], ['frog-themed-coins', 'Frogs'], ['ai-meme-coins', 'AI'], ['politifi', 'Politics'], ['celebrity-themed-coins', 'Famous people'], ['elon-musk-inspired-coins', 'Elon Musk'], ['anime-themed-coins', 'Anime'], ['parody-meme-coins', 'Parody'], ['chinese-meme', 'Chinese memes'], ['tiktok-meme', 'TikTok']];
const PADS = [['pump-fun', 'pump.fun'], ['letsbonk-fun-ecosystem', 'BONK.fun'], ['bagsapp-ecosystem', 'Bags'], ['believe-app-ecosystem', 'Believe']];

const markets = (category, page, extra = '') =>
  cgGet(`/coins/markets?vs_currency=usd&category=${category}&order=market_cap_desc&per_page=250&page=${page}${extra}`);

async function build() {
  const out = { at: new Date().toISOString() };
  const extra = '&price_change_percentage=1h,24h,7d,30d&sparkline=true';
  const [p1, p2] = await Promise.all([markets('solana-meme-coins', 1, extra), markets('solana-meme-coins', 2, extra)]);
  const raw = [...p1, ...p2].filter((c) => c.market_cap > 0);
  const coins = raw.map((c, i) => ({
    id: c.id, s: c.symbol.toUpperCase(), n: c.name, img: c.image, p: c.current_price,
    ch1: round2(c.price_change_percentage_1h_in_currency), ch: round2(c.price_change_percentage_24h),
    ch7: round2(c.price_change_percentage_7d_in_currency), ch30: round2(c.price_change_percentage_30d_in_currency),
    mc: Math.round(c.market_cap), v: Math.round(c.total_volume), ath: c.ath, athch: round2(c.ath_change_percentage), athd: c.ath_date?.slice(0, 10),
    // A 7-day line for the biggest 60 only: it is most of the payload.
    sp: i < 60 ? (c.sparkline_in_7d?.price || []).filter((_, j) => j % 4 === 0).map((x) => +x.toPrecision(4)) : undefined,
  }));
  const ids = new Set(coins.map((c) => c.id));

  const [cats, sol] = await Promise.all([
    cgGet('/coins/categories'),
    cgGet('/simple/price?ids=solana&vs_currencies=usd&include_24hr_change=true'),
  ]);
  const sm = cats.find((c) => c.id === 'solana-meme-coins');
  out.cat = { mc: sm.market_cap, ch: sm.market_cap_change_24h, v: sm.volume_24h };
  out.sol = sol.solana;

  // A group here is only its Solana meme coins. Its change is today's total against yesterday's.
  const group = async ([id, name]) => {
    const m = await markets(id, 1);
    const inSol = m.filter((c) => ids.has(c.id));
    const mc = inSol.reduce((a, c) => a + (c.market_cap || 0), 0);
    const v = inSol.reduce((a, c) => a + (c.total_volume || 0), 0);
    const prev = inSol.reduce((a, c) => a + (c.market_cap || 0) / (1 + (c.market_cap_change_percentage_24h ?? 0) / 100), 0);
    const ch = prev ? (mc / prev - 1) * 100 : 0;
    return { id, name, n: inSol.length, mc: Math.round(mc), v: Math.round(v), ch: round2(ch), coins: inSol.map((c) => c.id) };
  };
  // One at a time (gentle on the rate limit). One group failing leaves that group out, not the snapshot.
  const groups = async (list) => {
    const r = [];
    for (const t of list) {
      try { r.push(await group(t)); } catch (e) { console.error('snapshot group', t[0], e.message); }
    }
    return r;
  };
  out.themes = (await groups(THEMES)).filter((t) => t.n >= 3 && t.mc > 5e6);
  out.pads = (await groups(PADS)).filter((t) => t.n >= 3);

  const tokens = (d) => Object.fromEntries((d.included || []).filter((x) => x.type === 'token').map((t) => [t.id, t.attributes]));
  const num = (x) => (Number.isFinite(+x) ? +x : 0);
  const pool = (p, inc) => {
    const t = inc[p.relationships.base_token.data.id] || {};
    const a = p.attributes;
    return {
      // a: the token's own address, so the dashboard can open "Look up a token" for it.
      s: (t.symbol || '').toUpperCase(), n: t.name, a: t.address, img: t.image_url && !t.image_url.includes('missing') ? t.image_url : null,
      at: a.pool_created_at, mc: Math.round(num(a.market_cap_usd || a.fdv_usd)), v: Math.round(num(a.volume_usd?.h24)),
      ch1: round2(num(a.price_change_percentage?.h1)), ch: round2(num(a.price_change_percentage?.h24)),
      buys: num(a.transactions?.h24?.buys), sells: num(a.transactions?.h24?.sells), dex: p.relationships.dex?.data?.id,
    };
  };
  const [g, np, tp] = await Promise.all([
    cgGet('/onchain/pools/megafilter?networks=solana&dexes=pumpswap&sort=pool_created_at_desc&include=base_token,dex&page=1'),
    cgGet('/onchain/networks/solana/new_pools?include=base_token,dex'),
    cgGet('/onchain/networks/solana/trending_pools?include=base_token,dex&duration=1h'),
  ]);
  out.grads = (g.data || []).slice(0, 20).map((p) => pool(p, tokens(g)));
  out.newPools = (np.data || []).map((p) => pool(p, tokens(np)));
  out.trending = (tp.data || []).slice(0, 12).map((p) => pool(p, tokens(tp)));

  const keep = new Set([...out.themes, ...out.pads].flatMap((t) => t.coins));
  out.coins = coins.filter((c) => c.mc > 3e5 || keep.has(c.id));
  return out;
}

let cache = null;
let pending = null;

function refresh() {
  pending ??= build()
    .then((d) => { cache = d; })
    .catch((e) => { console.error('snapshot', e.message); if (!cache) throw e; })
    .finally(() => { pending = null; });
  return pending;
}

// The latest snapshot. Waits only when there is none yet; a stale copy is served at once
// while a fresh one is fetched in the background.
export async function getSnapshot() {
  if (!cache) await refresh();
  else if (Date.now() - Date.parse(cache.at) > MAX_AGE_MS) refresh().catch(() => {});
  return cache;
}
