// Usage: npm run samples -- <solana-wallet-address>
// Calls the PnL endpoint (page 1) and the trades endpoint (one 30 day window) once
// and writes the raw JSON to samples/. Nothing here prints the API key.
import 'dotenv/config';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { fetchWalletPnlPage, fetchTradesPage, fetchTokenPrices } from '../src/services/coingecko.js';

const address = process.argv[2];
if (!address || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address)) {
  console.error('Usage: npm run samples -- <solana-wallet-address>');
  process.exit(1);
}

const samplesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'samples');
await mkdir(samplesDir, { recursive: true });

async function save(name, data) {
  const file = path.join(samplesDir, `${name}-${address}.json`);
  await writeFile(file, JSON.stringify(data, null, 2));
  console.log(`saved ${path.relative(process.cwd(), file)}`);
}

try {
  const pnl = await fetchWalletPnlPage(address, 1);
  await save('pnl', pnl);

  const now = Date.now();
  const trades = await fetchTradesPage(address, now - 30 * 24 * 60 * 60 * 1000, now);
  await save('trades', trades);

  // Bonus: prices for up to 10 of the wallet's tokens, to check the price response shape.
  const addrs = (pnl?.data?.attributes?.token_stats ?? []).slice(0, 10).map((t) => t.address);
  if (addrs.length) await save('prices', { token_prices: await fetchTokenPrices(addrs) });
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
