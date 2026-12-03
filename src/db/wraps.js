import { pool } from './pool.js';

// The cached wrap if it was updated less than `maxAgeHours` ago, else null.
export async function getFreshWrap(walletAddress, year, maxAgeHours = 12) {
  const { rows } = await pool.query(
    `SELECT data
       FROM wraps
      WHERE wallet_address = $1
        AND year = $2
        AND updated_at > now() - make_interval(hours => $3)`,
    [walletAddress, year, maxAgeHours],
  );
  return rows[0]?.data ?? null;
}

export async function upsertWrap(walletAddress, year, data, tradeCount) {
  await pool.query(
    `INSERT INTO wraps (wallet_address, year, data, trade_count)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (wallet_address, year)
     DO UPDATE SET data = EXCLUDED.data,
                   trade_count = EXCLUDED.trade_count,
                   updated_at = now()`,
    [walletAddress, year, JSON.stringify(data), tradeCount],
  );
}

export async function pingDb() {
  await pool.query('SELECT 1');
}
