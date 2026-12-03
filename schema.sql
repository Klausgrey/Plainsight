CREATE TABLE IF NOT EXISTS wraps (
  wallet_address TEXT NOT NULL,
  year INT NOT NULL,
  data JSONB NOT NULL,
  trade_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (wallet_address, year)
);
