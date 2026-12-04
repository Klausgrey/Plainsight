// Dev only: serves a fresh Solana meme coin snapshot to the Plainsight sketch
// (frontend/sketches/plainsight.html). The CoinGecko key stays on this machine.
// Run from backend/:  node --env-file=.env scripts/sketchServer.js
import http from 'node:http';

const PORT = 8787;
const API = 'https://pro-api.coingecko.com/api/v3';
const KEY = process.env.COINGECKO_API_KEY;
if (!KEY) {
  console.error('COINGECKO_API_KEY is missing. Run with --env-file=.env from backend/.');
  process.exit(1);
}

const get = async (path) => {
  const r = await fetch(API + path, { headers: { accept: 'application/json', 'x-cg-pro-api-key': KEY } });
  if (!r.ok) throw new Error(`${path.split('?')[0]} answered ${r.status}`);
  return r.json();
};
const round2 = (x) => (x == null ? null : Math.round(x * 100) / 100);

const THEMES = [['dog-themed-coins', 'Dogs'], ['cat-themed-coins', 'Cats'], ['frog-themed-coins', 'Frogs'], ['ai-meme-coins', 'AI'], ['politifi', 'Politics'], ['celebrity-themed-coins', 'Famous people'], ['elon-musk-inspired-coins', 'Elon Musk'], ['anime-themed-coins', 'Anime'], ['parody-meme-coins', 'Parody'], ['chinese-meme', 'Chinese memes'], ['tiktok-meme', 'TikTok']];
const PADS = [['pump-fun', 'pump.fun'], ['letsbonk-fun-ecosystem', 'BONK.fun'], ['bagsapp-ecosystem', 'Bags'], ['believe-app-ecosystem', 'Believe']];

async function snapshot() {
  const out = { at: new Date().toISOString() };
  const page = (n) => get(`/coins/markets?vs_currency=usd&category=solana-meme-coins&order=market_cap_desc&per_page=250&page=${n}&price_change_percentage=1h,24h,7d,30d&sparkline=true`);
  const raw = [...(await page(1)), ...(await page(2))].filter((c) => c.market_cap > 0);
  const coins = raw.map((c, i) => ({
    id: c.id, s: c.symbol.toUpperCase(), n: c.name, img: c.image, p: c.current_price,
    ch1: round2(c.price_change_percentage_1h_in_currency), ch: round2(c.price_change_percentage_24h),
    ch7: round2(c.price_change_percentage_7d_in_currency), ch30: round2(c.price_change_percentage_30d_in_currency),
    mc: Math.round(c.market_cap), v: Math.round(c.total_volume), ath: c.ath, athch: round2(c.ath_change_percentage), athd: c.ath_date?.slice(0, 10),
    sp: i < 60 ? (c.sparkline_in_7d?.price || []).filter((_, j) => j % 4 === 0).map((x) => +x.toPrecision(4)) : undefined,
  }));
  const ids = new Set(coins.map((c) => c.id));

  const cats = await get('/coins/categories');
  const sm = cats.find((c) => c.id === 'solana-meme-coins');
  out.cat = { mc: sm.market_cap, ch: sm.market_cap_change_24h, v: sm.volume_24h };
  out.sol = (await get('/simple/price?ids=solana&vs_currencies=usd&include_24hr_change=true')).solana;

  // A category here is only its Solana meme coins.
  const group = async ([id, name]) => {
    const m = await get(`/coins/markets?vs_currency=usd&category=${id}&order=market_cap_desc&per_page=250&page=1`);
    const sol = m.filter((c) => ids.has(c.id));
    const mc = sol.reduce((a, c) => a + (c.market_cap || 0), 0);
    const v = sol.reduce((a, c) => a + (c.total_volume || 0), 0);
    const ch = mc ? sol.reduce((a, c) => a + (c.market_cap || 0) * (c.price_change_percentage_24h || 0), 0) / mc : 0;
    return { id, name, n: sol.length, mc: Math.round(mc), v: Math.round(v), ch: round2(ch), coins: sol.map((c) => c.id) };
  };
  out.themes = []; for (const t of THEMES) out.themes.push(await group(t));
  out.pads = []; for (const t of PADS) out.pads.push(await group(t));
  out.themes = out.themes.filter((t) => t.n >= 3 && t.mc > 5e6);
  out.pads = out.pads.filter((t) => t.n >= 3);

  const tokens = (d) => Object.fromEntries((d.included || []).filter((x) => x.type === 'token').map((t) => [t.id, t.attributes]));
  const pool = (p, inc) => {
    const t = inc[p.relationships.base_token.data.id] || {}; const a = p.attributes;
    return {
      s: (t.symbol || '').toUpperCase(), n: t.name, img: t.image_url && !t.image_url.includes('missing') ? t.image_url : null,
      at: a.pool_created_at, mc: Math.round(+(a.market_cap_usd || a.fdv_usd || 0)), v: Math.round(+(a.volume_usd?.h24 || 0)),
      ch1: round2(+(a.price_change_percentage?.h1 || 0)), ch: round2(+(a.price_change_percentage?.h24 || 0)),
      buys: a.transactions?.h24?.buys || 0, sells: a.transactions?.h24?.sells || 0, dex: p.relationships.dex?.data?.id,
    };
  };
  const g = await get('/onchain/pools/megafilter?networks=solana&dexes=pumpswap&sort=pool_created_at_desc&include=base_token,dex&page=1');
  out.grads = (g.data || []).slice(0, 20).map((p) => pool(p, tokens(g)));
  const np = await get('/onchain/networks/solana/new_pools?include=base_token,dex');
  out.newPools = (np.data || []).map((p) => pool(p, tokens(np)));
  const tp = await get('/onchain/networks/solana/trending_pools?include=base_token,dex&duration=1h');
  out.trending = (tp.data || []).slice(0, 12).map((p) => pool(p, tokens(tp)));

  const keep = new Set([...out.themes, ...out.pads].flatMap((t) => t.coins));
  out.coins = coins.filter((c) => c.mc > 3e5 || keep.has(c.id));
  return out;
}

// Refresh in the background every 2 minutes, and always answer at once with the latest copy.
let cache = null, pending = null;
const fontRequests = [];
function refresh() {
  pending ??= snapshot().then((d) => { cache = d; }).catch((e) => console.error(e.message)).finally(() => { pending = null; });
  return pending;
}
refresh();
setInterval(refresh, 120e3);
async function fresh() {
  if (!cache) await refresh();
  if (!cache) throw new Error('No snapshot yet');
  return cache;
}

http.createServer(async (req, res) => {
  const origin = req.headers.origin || '';
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) res.setHeader('access-control-allow-origin', origin);
  // "Can't find your font?" requests. Only a short font name is kept; in the real app this goes to a table.
  if (req.url === '/font-request' && req.method === 'POST') {
    let raw = '';
    req.on('data', (c) => { raw += c; if (raw.length > 200) req.destroy(); });
    req.on('end', () => {
      const name = raw.trim();
      if (!/^[A-Za-z0-9 \-]{2,40}$/.test(name)) { res.writeHead(400).end(); return; }
      fontRequests.push({ name, at: new Date().toISOString() });
      console.log(`Font request: ${name}`);
      res.writeHead(204).end();
    });
    return;
  }
  if (req.url !== '/snapshot') { res.writeHead(404).end(); return; }
  try {
    const body = JSON.stringify(await fresh());
    res.writeHead(200, { 'content-type': 'application/json' }).end(body);
  } catch (e) {
    console.error(e.message);
    res.writeHead(502, { 'content-type': 'application/json' }).end(JSON.stringify({ error: 'CoinGecko did not answer' }));
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Sketch data on http://localhost:${PORT}/snapshot`));
