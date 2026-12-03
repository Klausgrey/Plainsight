import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import wrapRouter from './routes/wrap.js';
import { pingDb } from './db/wraps.js';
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
app.use(express.json());

app.get('/api/health', async (req, res) => {
  let db = 'ok';
  try {
    await pingDb();
  } catch {
    db = 'down';
  }
  res.status(db === 'ok' ? 200 : 503).json({ status: db === 'ok' ? 'ok' : 'degraded', db });
});

app.use('/api/wrap', wrapRouter);

app.use(notFound);
app.use(errorHandler);

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
  console.log(`Cook or Cope API listening on port ${port}`);
});
