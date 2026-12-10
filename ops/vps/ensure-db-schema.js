/**
 * Idempotent SQLite migrations for the live volume (not only image build seed).
 * Run on container start and after deploy.
 */
const path = process.argv[2] || "/app/data/africa-insight.db";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const Database = require("better-sqlite3");

const db = new Database(path);

db.exec(`
CREATE TABLE IF NOT EXISTS support_momo_deposits (
  deposit_id TEXT PRIMARY KEY NOT NULL,
  phone TEXT NOT NULL,
  provider TEXT NOT NULL,
  currency TEXT NOT NULL,
  amount TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'INITIATED',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`);

db.close();
console.log("ensure-db-schema: OK", path);