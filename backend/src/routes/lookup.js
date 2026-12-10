import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { CoinGeckoError } from '../services/coingecko.js';
import { coinInfo, tokenInfo } from '../services/coinInfo.js';

const SOLANA_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/; // base58, 32 to 44 characters
const COIN_ID = /^[a-z0-9-]{1,100}$/; // CoinGecko coin ids, e.g. "dogwifcoin"

// Someone reading about coins opens a lot of them, so this is roomier than the Wrapped limit.
const limiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many requests. Try again in a few minutes.' },
});

// Errors written for people. A token CoinGecko has never seen is a 404, not a failure.
function send(res, work) {
  return work
    .then((data) => res.set('cache-control', 'public, max-age=300').json(data))
    .catch((err) => {
      if (!(err instanceof CoinGeckoError)) throw err;
      console.error(err.message);
      if (err.status === 404) return res.status(404).json({ error: 'not-found' });
      if (err.status === 429) return res.status(503).json({ error: 'CoinGecko is busy right now. Try again in a minute.' });
      return res.status(502).json({ error: "We couldn't get this coin's details from CoinGecko. Try again." });
    });
}

const router = Router();

router.get('/coin/:id', limiter, (req, res) => {
  const { id } = req.params;
  if (!COIN_ID.test(id)) return res.status(400).json({ error: 'Invalid coin id' });
  return send(res, coinInfo(id));
});

router.get('/token/:address', limiter, (req, res) => {
  const { address } = req.params;
  if (!SOLANA_ADDRESS.test(address)) return res.status(400).json({ error: 'Invalid Solana token address' });
  return send(res, tokenInfo(address));
});

export default router;
