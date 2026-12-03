import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import wrapRouter from './routes/wrap.js';
import { pingDb } from './db/wraps.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

const app = express();

app.set('trust proxy', 1); // Render sits behind one proxy; needed for per-IP rate limiting
app.disable('x-powered-by');
app.use(cors({ origin: process.env.FRONTEND_URL || false }));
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
