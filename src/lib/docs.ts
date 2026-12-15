import { randomBytes } from "node:crypto";
import {
  query,
  queryOne,
  rowToDoc,
  type Document,
  type DocumentRow,
  type VersionRow,
} from "./db";
import { cacheDel, cacheGet, cacheSet } from "./cache";
import { textFromContent, wordCountOf } from "./content";
import { getTemplate } from "./templates";

export type DocView = "all" | "starred" | "trash";

const DOC_TTL_SECONDS = 300;
const LIST_TTL_SECONDS = 120;
const VIEWS: DocView[] = ["all", "starred", "trash"];

const docId = () => `doc_${randomBytes(8).toString("hex")}`;

const docCacheKey = (userId: string, id: string) =>
  `dox:doc:${userId}:${id}`;
const listCacheKey = (userId: string, view: DocView) =>
  `dox:docs:${userId}:${view}`;

async function invalidateDocCaches(userId: string, id?: string) {
  const keys = VIEWS.map((view) => listCacheKey(userId, view));
  if (id) keys.push(docCacheKey(userId, id));
  await cacheDel(...keys);
}

export async function listDocuments(
  userId: string,
  view: DocView = "all",
): Promise<Document[]> {
  const key = listCacheKey(userId, view);
  const cached = await cacheGet<Document[]>(key);
  if (cached) return cached;

  const where =
    view === "trash"
      ? "owner_id = $1 AND trashed = TRUE"
      : view === "starred"
        ? "owner_id = $1 AND trashed = FALSE AND starred = TRUE"
        : "owner_id = $1 AND trashed = FALSE";
  const { rows } = await query<DocumentRow>(
    `SELECT * FROM documents WHERE ${where} ORDER BY updated_at DESC`,
    [userId],
  );
  const docs = rows.map(rowToDoc);
  await cacheSet(key, docs, LIST_TTL_SECONDS);
  return docs;
}

export async function getDocument(
  userId: string,
  id: string,
): Promise<Document | null> {
  const key = docCacheKey(userId, id);
  const cached = await cacheGet<Document>(key);
  if (cached) return cached;

  const row = await queryOne<DocumentRow>(
    "SELECT * FROM documents WHERE id = $1 AND owner_id = $2",
    [id, userId],
  );
  if (!row) return null;
  const doc = rowToDoc(row);
  await cacheSet(key, doc, DOC_TTL_SECONDS);
  return doc;
}

export async function touchDocument(userId: string, id: string) {
  // Deliberately keeps the cached document (its content is unchanged) so
  // opening a document does not force a cache miss on the next read.
  await query(
    "UPDATE documents SET last_opened_at = $1 WHERE id = $2 AND owner_id = $3",
    [Date.now(), id, userId],
  );
}

export async function createDocument(
  userId: string,
  input: {
    title?: string;
    templateId?: string;
    content?: string;
    sourceId?: string;
  } = {},
): Promise<Document> {
  const now = Date.now();
  let title = input.title?.trim() || "Untitled document";
  let content = input.content;

  if (input.sourceId) {
    const source = await getDocument(userId, input.sourceId);
    if (source) {
      content = content ?? source.content;
      title = input.title?.trim() || `${source.title} (copy)`;
    }
  }

  if (!content) {
    const template = getTemplate(input.templateId ?? "blank");
    if (template) {
      content = JSON.stringify(template.content);
      if (!input.title && template.id !== "blank") title = template.title;
    } else {
      content = JSON.stringify({ type: "doc", content: [{ type: "paragraph" }] });
    }
  }

  const plainText = textFromContent(content);
  const wordCount = wordCountOf(plainText);
  const id = docId();

  const row = await queryOne<DocumentRow>(
    `INSERT INTO documents
      (id, owner_id, title, content, plain_text, word_count, starred, trashed, ai_edits, created_at, updated_at, last_opened_at)
     VALUES ($1, $2, $3, $4, $5, $6, FALSE, FALSE, 0, $7, $8, $9)
     RETURNING *`,
    [
      id,
      userId,
      title.slice(0, 140),
      content,
      plainText,
      wordCount,
      now,
      now,
      now,
    ],
  );
  const doc = rowToDoc(row!);
  await invalidateDocCaches(userId);
  await cacheSet(docCacheKey(userId, id), doc, DOC_TTL_SECONDS);
  return doc;
}

export async function updateDocument(
  userId: string,
  id: string,
  patch: {
    title?: string;
    content?: string;
    starred?: boolean;
    trashed?: boolean;
    aiEdits?: number;
  },
): Promise<Document | null> {
  const updates: string[] = [];
  const values: unknown[] = [];
  const push = (value: unknown) => {
    values.push(value);
    return `$${values.length}`;
  };

  if (typeof patch.title === "string") {
    updates.push(`title = ${push(patch.title.trim().slice(0, 140) || "Untitled document")}`);
  }
  if (typeof patch.content === "string") {
    const plainText = textFromContent(patch.content);
    const wordCount = wordCountOf(plainText);
    updates.push(
      `content = ${push(patch.content)}`,
      `plain_text = ${push(plainText)}`,
      `word_count = ${push(wordCount)}`,
    );
  }
  if (typeof patch.starred === "boolean") {
    updates.push(`starred = ${push(patch.starred)}`);
  }
  if (typeof patch.trashed === "boolean") {
    updates.push(`trashed = ${push(patch.trashed)}`);
  }
  if (typeof patch.aiEdits === "number") {
    updates.push(`ai_edits = ${push(Math.max(0, Math.floor(patch.aiEdits)))}`);
  }

  updates.push(`updated_at = ${push(Date.now())}`);

  const idParam = push(id);
  const ownerParam = push(userId);

  const row = await queryOne<DocumentRow>(
    `UPDATE documents SET ${updates.join(", ")}
     WHERE id = ${idParam} AND owner_id = ${ownerParam}
     RETURNING *`,
    values,
  );
  if (!row) {
    // Document may have been deleted; drop any stale cache entry.
    await invalidateDocCaches(userId, id);
    return null;
  }

  const doc = rowToDoc(row);
  await cacheSet(docCacheKey(userId, id), doc, DOC_TTL_SECONDS);
  await cacheDel(...VIEWS.map((view) => listCacheKey(userId, view)));
  return doc;
}

export async function deleteDocumentPermanently(userId: string, id: string) {
  await query("DELETE FROM documents WHERE id = $1 AND owner_id = $2", [
    id,
    userId,
  ]);
  await invalidateDocCaches(userId, id);
}

export async function duplicateDocument(
  userId: string,
  id: string,
): Promise<Document | null> {
  const source = await getDocument(userId, id);
  if (!source) return null;
  return createDocument(userId, {
    title: `${source.title} (copy)`,
    content: source.content,
  });
}

export async function saveVersion(
  userId: string,
  id: string,
  label = "Manual snapshot",
): Promise<VersionRow | null> {
  const doc = await getDocument(userId, id);
  if (!doc) return null;
  const versionId = `ver_${randomBytes(8).toString("hex")}`;
  const now = Date.now();
  const row = await queryOne<VersionRow>(
    `INSERT INTO document_versions (id, document_id, title, content, label, created_at)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [versionId, id, doc.title, doc.content, label, now],
  );

  await query(
    `DELETE FROM document_versions
     WHERE document_id = $1 AND id NOT IN (
       SELECT id FROM document_versions WHERE document_id = $1 ORDER BY created_at DESC LIMIT 30
     )`,
    [id],
  );

  return row;
}

export type Version = {
  id: string;
  title: string;
  content: string;
  label: string;
  createdAt: number;
};

export async function listVersions(
  userId: string,
  id: string,
): Promise<Version[] | null> {
  const doc = await getDocument(userId, id);
  if (!doc) return null;
  const { rows } = await query<VersionRow>(
    "SELECT * FROM document_versions WHERE document_id = $1 ORDER BY created_at DESC LIMIT 30",
    [id],
  );
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    content: row.content,
    label: row.label,
    createdAt: Number(row.created_at),
  }));
}
