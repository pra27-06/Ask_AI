import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

let backend = null;

function createSqliteBackend(DatabaseSync, filename) {
  if (filename !== ":memory:") {
    fs.mkdirSync(path.dirname(filename), { recursive: true });
  }

  const db = new DatabaseSync(filename);
  db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      persona TEXT NOT NULL DEFAULT 'general',
      pinned INTEGER NOT NULL DEFAULT 0,
      messages_json TEXT NOT NULL,
      document_context_json TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `);

  const selectAllStmt = db.prepare(
    `SELECT * FROM sessions ORDER BY pinned DESC, updated_at DESC`
  );
  const selectOneStmt = db.prepare(`SELECT * FROM sessions WHERE id = ?`);
  const upsertStmt = db.prepare(`
    INSERT INTO sessions (id, title, persona, pinned, messages_json, document_context_json, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      persona = excluded.persona,
      pinned = excluded.pinned,
      messages_json = excluded.messages_json,
      document_context_json = excluded.document_context_json,
      updated_at = excluded.updated_at
  `);
  const deleteStmt = db.prepare(`DELETE FROM sessions WHERE id = ?`);

  return {
    all() {
      return selectAllStmt.all();
    },
    get(id) {
      return selectOneStmt.get(id);
    },
    upsert(row) {
      upsertStmt.run(
        row.id,
        row.title,
        row.persona,
        row.pinned,
        row.messages_json,
        row.document_context_json,
        row.created_at,
        row.updated_at
      );
    },
    remove(id) {
      deleteStmt.run(id);
    },
    close() {
      db.close();
    },
  };
}

function createMemoryBackend() {
  const store = new Map();
  return {
    all() {
      return Array.from(store.values()).sort((a, b) => {
        if (a.pinned !== b.pinned) return b.pinned - a.pinned;
        return b.updated_at - a.updated_at;
      });
    },
    get(id) {
      return store.get(id) || null;
    },
    upsert(row) {
      store.set(row.id, { ...row });
    },
    remove(id) {
      store.delete(id);
    },
    close() {
      store.clear();
    },
  };
}

function getBackend() {
  if (backend) return backend;

  const configuredPath = process.env.DB_PATH;
  const filename =
    configuredPath ||
    (process.env.VERCEL
      ? path.join(os.tmpdir(), "askai.sqlite")
      : path.join(__dirname, "../data/askai.sqlite"));

  try {
    const { DatabaseSync } = require("node:sqlite");
    backend = createSqliteBackend(DatabaseSync, filename);
  } catch (err) {
    console.warn("node:sqlite unavailable, using in-memory store:", err.message);
    backend = createMemoryBackend();
  }

  return backend;
}

function mapRowToSession(row) {
  let messages = [];
  let documentContext = null;

  try {
    messages = JSON.parse(row.messages_json || "[]");
  } catch {
    messages = [];
  }

  try {
    documentContext = row.document_context_json
      ? JSON.parse(row.document_context_json)
      : null;
  } catch {
    documentContext = null;
  }

  return {
    id: row.id,
    title: row.title,
    persona: row.persona || "general",
    pinned: Boolean(row.pinned),
    messages: Array.isArray(messages) ? messages : [],
    documentContext,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listSessions() {
  const store = getBackend();
  return store.all().map(mapRowToSession);
}

export async function upsertSession(session) {
  const store = getBackend();
  const now = Date.now();
  const id = String(session.id);
  const title =
    typeof session.title === "string" && session.title.trim()
      ? session.title.trim().slice(0, 120)
      : "New Chat";
  const persona =
    typeof session.persona === "string" && session.persona.trim()
      ? session.persona.trim()
      : "general";
  const pinned = session.pinned ? 1 : 0;
  const messagesJson = JSON.stringify(
    Array.isArray(session.messages) ? session.messages : []
  );
  const docContextJson = session.documentContext
    ? JSON.stringify(session.documentContext)
    : null;
  const createdAt = Number(session.createdAt) || now;
  const updatedAt = Number(session.updatedAt) || now;

  store.upsert({
    id,
    title,
    persona,
    pinned,
    messages_json: messagesJson,
    document_context_json: docContextJson,
    created_at: createdAt,
    updated_at: updatedAt,
  });

  const row = store.get(id);
  return mapRowToSession(row);
}

export async function deleteSession(id) {
  const store = getBackend();
  store.remove(String(id));
}

export async function closeDb() {
  if (!backend) return;
  backend.close();
  backend = null;
}
