import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import type { RateSnapshot } from "@pearch/shared";

// SQLite = zero-ops storage for the hackathon (Arc.md §3). File lives in data/ (gitignored).
const dbPath = process.env.DB_PATH ?? join(process.cwd(), "data", "pearch.db");
mkdirSync(dirname(dbPath), { recursive: true });

export const db = new Database(dbPath);
db.pragma("journal_mode = WAL");

db.exec(`
CREATE TABLE IF NOT EXISTS rate_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  protocol TEXT NOT NULL,
  asset TEXT NOT NULL,
  kind TEXT NOT NULL,
  apy REAL,
  apy30d REAL,
  exchange_rate REAL,
  market_rate REAL,
  tvl_usd REAL,
  risks TEXT NOT NULL,
  source TEXT NOT NULL,
  fetched_at TEXT NOT NULL,
  recorded_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_rate_history_lookup ON rate_history(protocol, asset, fetched_at);

-- Used by the trigger engine (next phase): one row per fired alert, dedupe_key UNIQUE.
CREATE TABLE IF NOT EXISTS alert_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  wallet TEXT NOT NULL,
  rule_key TEXT NOT NULL,
  kind TEXT NOT NULL,
  payload TEXT NOT NULL,
  dedupe_key TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
`);

const insertStmt = db.prepare(`
  INSERT INTO rate_history
    (protocol, asset, kind, apy, apy30d, exchange_rate, market_rate, tvl_usd, risks, source, fetched_at)
  VALUES
    (@protocol, @asset, @kind, @apy, @apy30d, @exchangeRate, @marketRate, @tvlUsd, @risks, @source, @fetchedAt)
`);

export const insertRates = db.transaction((rates: RateSnapshot[]) => {
  for (const r of rates) {
    insertStmt.run({
      protocol: r.protocol,
      asset: r.asset,
      kind: r.kind,
      apy: r.apy,
      apy30d: r.apy30d,
      exchangeRate: r.exchangeRate,
      marketRate: r.marketRate ?? null,
      tvlUsd: r.tvlUsd,
      risks: JSON.stringify(r.risks),
      source: r.source,
      fetchedAt: r.fetchedAt,
    });
  }
});

export interface HistoryQuery {
  protocol?: string;
  asset?: string;
  limit?: number;
}

export function getHistory(q: HistoryQuery): Record<string, unknown>[] {
  const limit = Math.min(Math.max(q.limit ?? 200, 1), 2000);
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (q.protocol) {
    where.push("protocol = ?");
    params.push(q.protocol);
  }
  if (q.asset) {
    where.push("asset = ?");
    params.push(q.asset);
  }
  const sql = `SELECT * FROM rate_history ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
    ORDER BY fetched_at DESC, id DESC LIMIT ?`;
  params.push(limit);
  return db.prepare(sql).all(...params) as Record<string, unknown>[];
}
