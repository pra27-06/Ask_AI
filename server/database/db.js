const fs = require("fs");
const os = require("os");
const path = require("path");
const sqlite3 = require("sqlite3");
const { open } = require("sqlite");

let dbPromise = null;

async function getDb() {
  if (dbPromise) return dbPromise;

  const configuredPath = process.env.DB_PATH;
  const filename =
    configuredPath ||
    (process.env.VERCEL
      ? path.join(os.tmpdir(), "askai.sqlite")
      : path.join(__dirname, "../data/askai.sqlite"));

  if (filename !== ":memory:") {
    fs.mkdirSync(path.dirname(filename), { recursive: true });
  }

  dbPromise = open({
    filename,
    driver: sqlite3.Database,
  }).then(async (db) => {
    await db.exec(`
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
    return db;
  });

  return dbPromise;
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

async function listSessions() {
  const db = await getDb();
  const rows = await db.all(
    `SELECT * FROM sessions ORDER BY pinned DESC, updated_at DESC`
  );
  return rows.map(mapRowToSession);
}

async function upsertSession(session) {
  const db = await getDb();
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

  await db.run(
    `
    INSERT INTO sessions (id, title, persona, pinned, messages_json, document_context_json, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      persona = excluded.persona,
      pinned = excluded.pinned,
      messages_json = excluded.messages_json,
      document_context_json = excluded.document_context_json,
      updated_at = excluded.updated_at
    `,
    [
      id,
      title,
      persona,
      pinned,
      messagesJson,
      docContextJson,
      createdAt,
      updatedAt,
    ]
  );

  const row = await db.get(`SELECT * FROM sessions WHERE id = ?`, [id]);
  return mapRowToSession(row);
}

async function deleteSession(id) {
  const db = await getDb();
  await db.run(`DELETE FROM sessions WHERE id = ?`, [String(id)]);
}

async function closeDb() {
  if (!dbPromise) return;
  const db = await dbPromise;
  dbPromise = null;
  await db.close();
}

module.exports = {
  getDb,
  listSessions,
  upsertSession,
  deleteSession,
  closeDb,
};
