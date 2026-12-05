import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { getWrap } from '../services/wrapService.js';

const SOLANA_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/; // base58, 32 to 44 characters

const limiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many requests. Try again in a few minutes.' },
});

const router = Router();

router.get('/:address', limiter, async (req, res) => {
  const { address } = req.params;
  if (!SOLANA_ADDRESS.test(address)) {
    return res.status(400).json({ error: 'Invalid Solana wallet address' });
  }
  const wrap = await getWrap(address);
  // Key order matches the documented response shape.
  const { wallet, year, generatedAt, cached, ...rest } = wrap;
  res.json({ wallet, year, generatedAt, cached, ...rest });
});

export default router;
