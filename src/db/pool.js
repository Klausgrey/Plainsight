import pg from 'pg';

if (!process.env.DATABASE_URL) {
  console.warn('DATABASE_URL is not set: database calls will fail');
}

// Neon requires TLS. Its certificates are publicly trusted, so verification stays on.
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: true },
  max: 5,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
});

pool.on('error', (err) => {
  console.error('Postgres pool error:', err.message);
});
