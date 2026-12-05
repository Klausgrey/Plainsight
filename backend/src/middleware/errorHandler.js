import { CoinGeckoError } from '../services/coingecko.js';

export function notFound(req, res) {
  res.status(404).json({ error: 'Not found' });
}

// Always answers { error }. Upstream details are logged server side only (they never hold the key).
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof CoinGeckoError) {
    console.error(err.message);
    if (err.status === 429) {
      return res.status(503).json({ error: 'CoinGecko is busy right now. Try again in a minute.' });
    }
    return res.status(502).json({ error: "We couldn't get this wallet's data from CoinGecko. Try again." });
  }

  const status = err.status ?? err.statusCode ?? 500;
  if (status === 503 && err.message) return res.status(503).json({ error: err.message }); // "busy", written for people
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong on our side. Try again.' : err.message });
}
