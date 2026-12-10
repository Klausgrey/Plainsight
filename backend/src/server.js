import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import wrapRouter from './routes/wrap.js';
import lookupRouter from './routes/lookup.js';
import { getSnapshot } from './services/marketSnapshot.js';
import { pingDb } from './db/wraps.js';
import { pool } from './db/pool.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

const app = express();

app.set('trust proxy', 1); // Render sits behind one proxy; needed for per-IP rate limiting
app.disable('x-powered-by');
// FRONTEND_URL: one origin or a comma-separated list, e.g.
// "https://cookorcope.vercel.app,http://localhost:5173". Trailing slashes are ignored.
const allowedOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);
app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : false }));
// The app works without the database (it is only a cache), so health never fails on it.
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.get('/api/health/db', async (req, res) => {
  let db = 'ok';
  try {
    await pingDb();
  } catch {
    db = 'down';
  }
  res.status(db === 'ok' ? 200 : 503).json({ status: db === 'ok' ? 'ok' : 'degraded', db });
});

app.use('/api/wrap', wrapRouter);
// One coin in detail (/api/coin/:id) and any token by its address (/api/token/:address).
app.use('/api', lookupRouter);

// Today's meme coin market for the Plainsight dashboard and landing page. Same data for
// everyone, so browsers and CDNs may keep it for a minute.
app.get('/api/snapshot', async (req, res) => {
  const snap = await getSnapshot();
  res.set('cache-control', 'public, max-age=60').json(snap);
});

// "Can't find your font?" requests from the reading panel. Only a short font name is kept (logged).
const fontLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false });
app.post('/api/font-request', fontLimiter, express.text({ limit: '1kb' }), (req, res) => {
  // A plain-text POST skips the browser's CORS check, so refuse pages that are not ours.
  if (!allowedOrigins.includes(req.get('origin'))) return res.sendStatus(403);
  const name = String(req.body ?? '').trim();
  if (!/^[A-Za-z0-9 -]{2,40}$/.test(name)) return res.sendStatus(400);
  console.log(`Font request: ${name}`);
  res.sendStatus(204);
});

app.use(notFound);
app.use(errorHandler);

const port = Number(process.env.PORT) || 3000;
const server = app.listen(port, (err) => {
  if (err) throw err; // e.g. port already in use: crash loudly instead of exiting quietly
  console.log(`Cook or Cope API listening on port ${port}`);
});

// Render sends SIGTERM on every deploy: let wraps being built finish, then close the DB pool.
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    server.close(() => pool.end().finally(() => process.exit(0)));
    setTimeout(() => process.exit(1), 25_000).unref();
  });
}
