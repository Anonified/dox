import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { Pool, type PoolClient, type QueryResultRow } from "pg";
import { demoDocuments } from "./demo-content";
import { starterDocuments } from "./starter-docs";
import { textFromContent, wordCountOf } from "./content";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export type UserRow = {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  role: string;
  avatar_color: string;
  created_at: number;
};

export type DocumentRow = {
  id: string;
  owner_id: string;
  title: string;
  content: string;
  plain_text: string;
  word_count: number;
  starred: boolean;
  trashed: boolean;
  ai_edits: number;
  created_at: number;
  updated_at: number;
  last_opened_at: number | null;
};

export type VersionRow = {
  id: string;
  document_id: string;
  title: string;
  content: string;
  label: string;
  created_at: number;
};

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarColor: string;
  createdAt: number;
};

export type Document = {
  id: string;
  title: string;
  content: string;
  plainText: string;
  wordCount: number;
  starred: boolean;
  trashed: boolean;
  aiEdits: number;
  createdAt: number;
  updatedAt: number;
  lastOpenedAt: number | null;
};

/* ------------------------------------------------------------------ */
/*  Database (PostgreSQL)                                              */
/* ------------------------------------------------------------------ */

const globalForDb = globalThis as unknown as {
  __doxPool?: Pool;
  __doxDbReady?: Promise<void>;
};

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'member',
    avatar_color TEXT NOT NULL DEFAULT '#F05D23',
    starter_docs_seeded BOOLEAN NOT NULL DEFAULT FALSE,
    created_at BIGINT NOT NULL
  );

  ALTER TABLE users ADD COLUMN IF NOT EXISTS starter_docs_seeded BOOLEAN NOT NULL DEFAULT FALSE;

  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at BIGINT NOT NULL,
    created_at BIGINT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    plain_text TEXT NOT NULL DEFAULT '',
    word_count INTEGER NOT NULL DEFAULT 0,
    starred BOOLEAN NOT NULL DEFAULT FALSE,
    trashed BOOLEAN NOT NULL DEFAULT FALSE,
    ai_edits INTEGER NOT NULL DEFAULT 0,
    created_at BIGINT NOT NULL,
    updated_at BIGINT NOT NULL,
    last_opened_at BIGINT
  );

  CREATE TABLE IF NOT EXISTS user_settings (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    ai_provider TEXT NOT NULL DEFAULT 'local',
    ai_api_key TEXT NOT NULL DEFAULT '',
    ai_model TEXT NOT NULL DEFAULT '',
    updated_at BIGINT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS document_versions (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    label TEXT NOT NULL DEFAULT 'Snapshot',
    created_at BIGINT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
  CREATE INDEX IF NOT EXISTS idx_documents_owner ON documents(owner_id, trashed, updated_at DESC);
  CREATE INDEX IF NOT EXISTS idx_versions_document ON document_versions(document_id, created_at DESC);
`;

function getPool(): Pool {
  if (globalForDb.__doxPool) return globalForDb.__doxPool;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Add a PostgreSQL connection string to your environment.",
    );
  }

  const wantsSsl =
    process.env.DATABASE_SSL === "true" ||
    /[?&]sslmode=(require|verify-ca|verify-full)/i.test(connectionString);

  const pool = new Pool({
    connectionString,
    ssl: wantsSsl ? { rejectUnauthorized: false } : undefined,
    max: Number(process.env.DATABASE_POOL_MAX ?? 10),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });
  pool.on("error", (error) => {
    console.error("Unexpected PostgreSQL pool error", error);
  });

  globalForDb.__doxPool = pool;
  return pool;
}

function ensureReady(): Promise<void> {
  if (!globalForDb.__doxDbReady) {
    globalForDb.__doxDbReady = initDb().catch((error) => {
      // Allow a later request to retry if the database was briefly unavailable.
      globalForDb.__doxDbReady = undefined;
      throw error;
    });
  }
  return globalForDb.__doxDbReady;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<{ rows: T[]; rowCount: number | null }> {
  await ensureReady();
  const result = await getPool().query<T>(text, params);
  return { rows: result.rows, rowCount: result.rowCount };
}

export async function queryOne<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<T | null> {
  const { rows } = await query<T>(text, params);
  return rows[0] ?? null;
}

async function initDb(): Promise<void> {
  const pool = getPool();
  await pool.query(SCHEMA);
  await seed(pool);
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  if (candidate.length !== expected.length) return false;
  return timingSafeEqual(candidate, expected);
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function rowToUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    avatarColor: row.avatar_color,
    createdAt: Number(row.created_at),
  };
}

export function rowToDoc(row: DocumentRow): Document {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    plainText: row.plain_text,
    wordCount: Number(row.word_count),
    starred: Boolean(row.starred),
    trashed: Boolean(row.trashed),
    aiEdits: Number(row.ai_edits),
    createdAt: Number(row.created_at),
    updatedAt: Number(row.updated_at),
    lastOpenedAt:
      row.last_opened_at == null ? null : Number(row.last_opened_at),
  };
}

/* ------------------------------------------------------------------ */
/*  Seed                                                               */
/* ------------------------------------------------------------------ */

async function backfillStarterDocs(client: PoolClient): Promise<void> {
  const { rows: users } = await client.query<{ id: string }>(
    "SELECT id FROM users WHERE starter_docs_seeded = FALSE",
  );
  for (const user of users) {
    const { rows: countRows } = await client.query<{ count: number }>(
      "SELECT COUNT(*)::int AS count FROM documents WHERE owner_id = $1",
      [user.id],
    );
    const count = countRows[0]?.count ?? 0;
    // Accounts that already have a populated workspace keep only their own docs.
    if (count > 1) {
      await client.query(
        "UPDATE users SET starter_docs_seeded = TRUE WHERE id = $1",
        [user.id],
      );
      continue;
    }

    const now = Date.now();
    for (const [index, doc] of starterDocuments.entries()) {
      const content = JSON.stringify(doc.content);
      const plainText = textFromContent(content);
      const wordCount = wordCountOf(plainText);
      const id = `doc_${randomBytes(8).toString("hex")}`;
      await client.query(
        `INSERT INTO documents
          (id, owner_id, title, content, plain_text, word_count, starred, trashed, ai_edits, created_at, updated_at, last_opened_at)
         VALUES ($1, $2, $3, $4, $5, $6, FALSE, FALSE, 0, $7, $8, $9)`,
        [
          id,
          user.id,
          doc.title,
          content,
          plainText,
          wordCount,
          now - (index + 1) * 1000 * 60 * 19,
          now - index * 1000 * 60 * 4,
          null,
        ],
      );
    }
    await client.query(
      "UPDATE users SET starter_docs_seeded = TRUE WHERE id = $1",
      [user.id],
    );
  }
}

async function seed(pool: Pool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // Serialize seeding across multiple app instances starting at once.
    await client.query("SELECT pg_advisory_xact_lock(728391)");
    const existing = await client.query<{ count: number }>(
      "SELECT COUNT(*)::int AS count FROM users",
    );
    if ((existing.rows[0]?.count ?? 0) > 0) {
      await backfillStarterDocs(client);
      await client.query("COMMIT");
      return;
    }

    const now = Date.now();
    const adminId = "usr_admin_dox";
    await client.query(
      `INSERT INTO users (id, email, name, password_hash, role, avatar_color, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        adminId,
        "admin@dox.app",
        "Alex Morgan",
        hashPassword("DoxAdmin123!"),
        "admin",
        "#F05D23",
        now,
      ],
    );

    for (const [index, doc] of demoDocuments.entries()) {
      await client.query(
        `INSERT INTO documents
          (id, owner_id, title, content, plain_text, word_count, starred, trashed, ai_edits, created_at, updated_at, last_opened_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
        [
          doc.id,
          adminId,
          doc.title,
          JSON.stringify(doc.content),
          doc.plainText,
          doc.wordCount,
          Boolean(doc.starred),
          Boolean(doc.trashed),
          doc.aiEdits,
          now - (index + 1) * 1000 * 60 * 37,
          now - index * 1000 * 60 * 24,
          index === 0 ? now : null,
        ],
      );
    }

    await backfillStarterDocs(client);
    await client.query("COMMIT");
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // ignore rollback errors
    }
    throw error;
  } finally {
    client.release();
  }
}
