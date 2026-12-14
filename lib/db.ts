import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";

export type SqlParam = string | number | null;
export type SqlRow = Record<string, unknown>;

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    niche TEXT NOT NULL DEFAULT 'tech',
    plan TEXT NOT NULL DEFAULT 'free',
    business_name TEXT NOT NULL DEFAULT '',
    bank_info TEXT NOT NULL DEFAULT '',
    business_address TEXT NOT NULL DEFAULT '',
    tax_rate INTEGER NOT NULL DEFAULT 10,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS password_resets (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    client TEXT NOT NULL,
    budget INTEGER NOT NULL DEFAULT 0,
    deadline TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Berjalan',
    scope_note TEXT NOT NULL DEFAULT '',
    share_token TEXT UNIQUE NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS milestones (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    completed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS time_entries (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id TEXT NOT NULL,
    note TEXT NOT NULL,
    duration_sec INTEGER NOT NULL,
    billable INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS invoices (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id TEXT,
    number TEXT NOT NULL,
    client TEXT NOT NULL,
    project_title TEXT NOT NULL,
    amount INTEGER NOT NULL,
    due_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Draft',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS expenses (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    amount INTEGER NOT NULL,
    date TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS bookmarks (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    article_url TEXT NOT NULL,
    title TEXT NOT NULL,
    source TEXT NOT NULL,
    snippet TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',
    saved_at TEXT NOT NULL,
    UNIQUE(user_id, article_url)
  )`,
  `CREATE TABLE IF NOT EXISTS subscriptions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan TEXT NOT NULL,
    amount INTEGER NOT NULL,
    payment_method TEXT NOT NULL,
    status TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
];

function getD1Config() {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim() || "";
  const databaseId = process.env.CLOUDFLARE_D1_DATABASE_ID?.trim() || "";
  const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim() || "";
  if (accountId && databaseId && apiToken) {
    return { accountId, databaseId, apiToken };
  }
  return null;
}

export function getDatabaseDriver(): "cloudflare-d1" | "local-sqlite" {
  return getD1Config() ? "cloudflare-d1" : "local-sqlite";
}

let d1Initialized = false;

async function queryD1(sql: string, params: SqlParam[] = []): Promise<SqlRow[]> {
  const cfg = getD1Config();
  if (!cfg) {
    throw new Error("Cloudflare D1 tidak terkonfigurasi.");
  }

  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${cfg.accountId}/d1/database/${cfg.databaseId}/query`;

  const execOne = async (statement: string, bindings: SqlParam[] = []) => {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ sql: statement, params: bindings }),
      cache: "no-store",
    });

    const data = (await res.json()) as {
      success?: boolean;
      errors?: { message?: string }[];
      result?: { results?: SqlRow[] }[];
    };

    if (!res.ok || !data.success) {
      const msg = data.errors?.map((e) => e.message).join("; ") || "D1 query gagal";
      throw new Error(`Cloudflare D1 error: ${msg}`);
    }

    return data.result?.[0]?.results || [];
  };

  if (!d1Initialized) {
    d1Initialized = true;
    for (const stmt of SCHEMA_STATEMENTS) {
      await execOne(stmt);
    }
  }

  return execOne(sql, params);
}

let localDb: DatabaseSync | null = null;

async function getLocalSqlite(): Promise<DatabaseSync> {
  if (localDb) return localDb;

  const { DatabaseSync } = await import("node:sqlite");
  const isServerless = Boolean(
    process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
  );
  let dataDir = isServerless
    ? path.join(os.tmpdir(), "karya-data")
    : path.join(process.cwd(), "data");
  try {
    if (!fs.existsSync(/*turbopackIgnore: true*/ dataDir)) {
      fs.mkdirSync(/*turbopackIgnore: true*/ dataDir, { recursive: true });
    }
  } catch {
    dataDir = path.join(os.tmpdir(), "karya-data");
    if (!fs.existsSync(/*turbopackIgnore: true*/ dataDir)) {
      fs.mkdirSync(/*turbopackIgnore: true*/ dataDir, { recursive: true });
    }
  }
  const dbPath = path.join(dataDir, "karya.db");
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");

  for (const stmt of SCHEMA_STATEMENTS) {
    db.exec(stmt);
  }

  const alterStatements = [
    "ALTER TABLE users ADD COLUMN business_name TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE users ADD COLUMN bank_info TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE users ADD COLUMN business_address TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE users ADD COLUMN tax_rate INTEGER NOT NULL DEFAULT 10",
  ];
  for (const sql of alterStatements) {
    try {
      db.exec(sql);
    } catch {
      // Column already exists
    }
  }

  localDb = db;
  return db;
}

export async function dbAll<T = SqlRow>(
  sql: string,
  params: SqlParam[] = []
): Promise<T[]> {
  if (getD1Config()) {
    return (await queryD1(sql, params)) as T[];
  }
  const db = await getLocalSqlite();
  return db.prepare(sql).all(...params) as T[];
}

export async function dbGet<T = SqlRow>(
  sql: string,
  params: SqlParam[] = []
): Promise<T | undefined> {
  const rows = await dbAll<T>(sql, params);
  return rows[0];
}

export async function dbRun(sql: string, params: SqlParam[] = []): Promise<void> {
  if (getD1Config()) {
    await queryD1(sql, params);
    return;
  }
  const db = await getLocalSqlite();
  db.prepare(sql).run(...params);
}
