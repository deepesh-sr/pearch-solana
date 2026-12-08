import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import type { OpportunityCard, RateSnapshot } from "@pearch/shared";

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
  apy30d_method TEXT,
  exchange_rate REAL,
  market_rate REAL,
  tvl_usd REAL,
  risks TEXT NOT NULL,
  source TEXT NOT NULL,
  fetched_at TEXT NOT NULL,
  recorded_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_rate_history_lookup ON rate_history(protocol, asset, fetched_at);

-- Used by the push sender (Phase 4): one row per fired alert, dedupe_key UNIQUE.
CREATE TABLE IF NOT EXISTS alert_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  wallet TEXT NOT NULL,
  rule_key TEXT NOT NULL,
  kind TEXT NOT NULL,
  payload TEXT NOT NULL,
  dedupe_key TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Opportunity cards (Phase 3). dedupe_key includes a cooldown window bucket,
-- so the same rule re-fires at most once per cooldown window.
CREATE TABLE IF NOT EXISTS cards (
  id TEXT PRIMARY KEY,
  wallet TEXT,
  kind TEXT NOT NULL,
  rule_key TEXT NOT NULL,
  dedupe_key TEXT NOT NULL UNIQUE,
  payload TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_cards_expires ON cards(expires_at);
`);

// Migration for DBs created before apy30d_method existed (safe to re-run).
try {
  db.exec(`ALTER TABLE rate_history ADD COLUMN apy30d_method TEXT`);
} catch {
  /* column already exists */
}

// Migration for DBs created before the clearer card-kind names (safe to re-run).
// Updates kind, dedupe key, and stored payload together so no duplicates appear.
for (const [oldKind, newKind] of [
  ["rate_gap", "better_rate"],
  ["position_change", "money_alert"],
  ["rotation", "yield_switch"],
] as const) {
  db.prepare(
    `UPDATE cards
     SET kind = @newKind,
         dedupe_key = replace(dedupe_key, @oldKind, @newKind),
         payload = json_set(payload, '$.kind', @newKind)
     WHERE kind = @oldKind`,
  ).run({ oldKind, newKind });
}

const insertRateStmt = db.prepare(`
  INSERT INTO rate_history
    (protocol, asset, kind, apy, apy30d, apy30d_method, exchange_rate, market_rate, tvl_usd, risks, source, fetched_at)
  VALUES
    (@protocol, @asset, @kind, @apy, @apy30d, @apy30dMethod, @exchangeRate, @marketRate, @tvlUsd, @risks, @source, @fetchedAt)
`);

export const insertRates = db.transaction((rates: RateSnapshot[]) => {
  for (const r of rates) {
    insertRateStmt.run({
      protocol: r.protocol,
      asset: r.asset,
      kind: r.kind,
      apy: r.apy,
      apy30d: r.apy30d,
      apy30dMethod: r.apy30dMethod ?? null,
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

/**
 * Mean of the last N stored apy30d samples — smooths the market-ratio estimate.
 * Only samples from the current estimator are used: mixing methods (e.g. the old
 * single-spot ratio) produced meaningless spreads.
 */
export function smoothedApy30d(protocol: string, asset: string, samples: number): number | null {
  const row = db
    .prepare(
      `SELECT AVG(apy30d) AS avg FROM (
         SELECT apy30d FROM rate_history
         WHERE protocol = ? AND asset = ? AND apy30d IS NOT NULL
           AND apy30d_method LIKE '%daily means%'
         ORDER BY fetched_at DESC, id DESC LIMIT ?
       )`,
    )
    .get(protocol, asset, samples) as { avg: number | null } | undefined;
  return row?.avg ?? null;
}

const insertCardStmt = db.prepare(`
  INSERT INTO cards (id, wallet, kind, rule_key, dedupe_key, payload, created_at, expires_at)
  VALUES (@id, @wallet, @kind, @ruleKey, @dedupeKey, @payload, @createdAt, @expiresAt)
`);

const updateCardStmt = db.prepare(`
  UPDATE cards
  SET payload = @payload,
      expires_at = @expiresAt,
      kind = @kind,
      rule_key = @ruleKey,
      wallet = @wallet
  WHERE dedupe_key = @dedupeKey
`);

/**
 * Insert on first fire, refresh in place on later evaluations.
 * Keeping the original id makes deep links and card detail stable.
 * Returns true only on the first fire (used for push dedupe later).
 */
export function upsertCard(card: OpportunityCard, dedupeKey: string): { isNew: boolean; id: string } {
  const existing = db.prepare(`SELECT id FROM cards WHERE dedupe_key = ?`).get(dedupeKey) as
    | { id: string }
    | undefined;
  if (existing) {
    const payload = { ...card, id: existing.id };
    updateCardStmt.run({
      payload: JSON.stringify(payload),
      expiresAt: card.expiresAt,
      kind: card.kind,
      ruleKey: card.ruleKey,
      wallet: card.wallet,
      dedupeKey,
    });
    return { isNew: false, id: existing.id };
  }
  insertCardStmt.run({
    id: card.id,
    wallet: card.wallet,
    kind: card.kind,
    ruleKey: card.ruleKey,
    dedupeKey,
    payload: JSON.stringify(card),
    createdAt: card.createdAt,
    expiresAt: card.expiresAt,
  });
  return { isNew: true, id: card.id };
}

export function getActiveCards(wallet?: string, limit = 50): OpportunityCard[] {
  const now = new Date().toISOString();
  const rows = (
    wallet
      ? db
          .prepare(
            `SELECT payload FROM cards WHERE expires_at > ? AND (wallet IS NULL OR wallet = ?)
             ORDER BY created_at DESC LIMIT ?`,
          )
          .all(now, wallet, limit)
      : db
          .prepare(`SELECT payload FROM cards WHERE expires_at > ? ORDER BY created_at DESC LIMIT ?`)
          .all(now, limit)
  ) as { payload: string }[];
  return rows.map((r) => JSON.parse(r.payload) as OpportunityCard);
}

export function getCardById(id: string): OpportunityCard | null {
  const row = db.prepare(`SELECT payload FROM cards WHERE id = ?`).get(id) as
    | { payload: string }
    | undefined;
  return row ? (JSON.parse(row.payload) as OpportunityCard) : null;
}

/**
 * Expire global cards that are no longer candidates. This prevents a stale
 * "rate fell" card from staying on screen after the rate recovers.
 */
export function expireStaleCards(activeDedupeKeys: string[]): number {
  const now = new Date().toISOString();
  if (!activeDedupeKeys.length) {
    return db
      .prepare(`UPDATE cards SET expires_at = ? WHERE expires_at > ? AND wallet IS NULL`)
      .run(now, now).changes;
  }
  const placeholders = activeDedupeKeys.map(() => "?").join(",");
  return db
    .prepare(
      `UPDATE cards SET expires_at = ?
       WHERE expires_at > ? AND wallet IS NULL AND dedupe_key NOT IN (${placeholders})`,
    )
    .run(now, now, ...activeDedupeKeys).changes;
}
