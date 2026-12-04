// Reads transaction fees straight from the Solana blockchain over JSON-RPC.
//
// Every Solana transaction pays its fee to the network, and the exact amount is stored
// on-chain (meta.fee, in lamports: 1 SOL = 1,000,000,000 lamports). CoinGecko's trades
// carry the transaction hash, so we look each one up here.
//
// A busy wallet has thousands of transactions, and free RPC endpoints rate-limit hard,
// so we read an even sample spread across the year and scale it up. Fees for one wallet
// barely change from trade to trade, so a sample of a few dozen is a close estimate.
// Set SOLANA_RPC_URL (for example a free Helius or QuickNode endpoint) for a bigger
// sample; without it we use the public endpoint with a small one.

const PUBLIC_RPC = 'https://api.mainnet-beta.solana.com';
const LAMPORTS_PER_SOL = 1_000_000_000;
const BATCH = 10;
const TIMEOUT_MS = 15_000;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rpcUrl = () => process.env.SOLANA_RPC_URL || PUBLIC_RPC;
const sampleSize = () => (process.env.SOLANA_RPC_URL ? 300 : 40);

async function rpcBatch(signatures) {
  const body = signatures.map((sig, id) => ({
    jsonrpc: '2.0',
    id,
    method: 'getTransaction',
    params: [sig, { encoding: 'json', maxSupportedTransactionVersion: 0, commitment: 'confirmed' }],
  }));
  const res = await fetch(rpcUrl(), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) return [];
  const json = await res.json().catch(() => null);
  if (!Array.isArray(json)) return [];
  return json.map((x) => x?.result?.meta?.fee).filter((f) => Number.isFinite(f));
}

/** Picks `n` items spread evenly through `list` (oldest to newest). */
export function evenSample(list, n) {
  if (list.length <= n) return list;
  const step = list.length / n;
  return Array.from({ length: n }, (_, i) => list[Math.floor(i * step)]);
}

/**
 * Network fees paid by the wallet's trades.
 * `trades`: prepared trades (each with txHash and solUsd), oldest first.
 * Returns null when no fee could be read; the wrap simply leaves the screen out.
 */
export async function fetchNetworkFees(trades) {
  // One fee per transaction, however many swaps it held.
  const byTx = new Map();
  for (const t of trades) if (t.txHash && !byTx.has(t.txHash)) byTx.set(t.txHash, t);
  const txs = [...byTx.values()];
  if (!txs.length) return null;

  const sample = evenSample(txs, sampleSize());
  const fees = [];
  for (let i = 0; i < sample.length; i += BATCH) {
    const chunk = sample.slice(i, i + BATCH);
    try {
      fees.push(...(await rpcBatch(chunk.map((t) => t.txHash))));
    } catch {
      // A slow or refused batch: keep what we have.
    }
    if (i + BATCH < sample.length) await sleep(process.env.SOLANA_RPC_URL ? 150 : 1100);
  }
  if (fees.length < Math.min(5, txs.length)) return null;

  const avgLamports = fees.reduce((a, b) => a + b, 0) / fees.length;
  const totalSol = (avgLamports * txs.length) / LAMPORTS_PER_SOL;
  // Dollars at the SOL price of the day each trade happened, where we know it.
  const prices = txs.map((t) => t.solUsd).filter((p) => Number.isFinite(p) && p > 0);
  const avgSolUsd = prices.length ? prices.reduce((a, b) => a + b, 0) / prices.length : null;
  const totalUsd = avgSolUsd === null ? null : (avgLamports / LAMPORTS_PER_SOL) * prices.reduce((a, b) => a + b, 0) * (txs.length / prices.length);

  return {
    transactions: txs.length,
    sampled: fees.length,
    estimated: fees.length < txs.length,
    totalSol: Math.round(totalSol * 1e6) / 1e6,
    totalUsd: totalUsd === null ? null : Math.round(totalUsd * 100) / 100,
    avgFeeSol: Math.round((avgLamports / LAMPORTS_PER_SOL) * 1e9) / 1e9,
  };
}
