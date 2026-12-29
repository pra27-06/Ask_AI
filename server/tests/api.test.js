const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

process.env.DB_PATH = ":memory:";
process.env.RATE_LIMIT_MAX = "50";
process.env.UPLOAD_RATE_LIMIT_MAX = "50";

const { createApp } = require("../server");
const { closeDb } = require("../database/db");
const {
  buildEnhancePrompt,
  buildChatPrompt,
  normalizeEnhanceMode,
  normalizePersona,
} = require("../ai/gemini");

let server;
let baseUrl;

before(async () => {
  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await closeDb();
});

describe("AskAI Prompt & Persona Builders", () => {
  it("normalizes enhance modes and falls back to balanced", () => {
    assert.equal(normalizeEnhanceMode("Coding"), "coding");
    assert.equal(normalizeEnhanceMode("CONCISE"), "concise");
    assert.equal(normalizeEnhanceMode("unknown"), "balanced");
  });

  it("buildEnhancePrompt forbids template labels like Role/Context/Task", () => {
    const prompt = buildEnhancePrompt("fruits", "balanced");
    assert.match(prompt, /NEVER use template section labels/i);
    assert.match(prompt, /fruits/);
  });

  it("normalizes personas and injects persona instruction", () => {
    assert.equal(normalizePersona("Engineer"), "engineer");
    assert.equal(normalizePersona("invalid"), "general");
    const chatPrompt = buildChatPrompt({
      prompt: "Review this code",
      persona: "engineer",
    });
    assert.match(chatPrompt, /Senior Software Engineer/);
  });
});

describe("AskAI Express API & SQLite Sessions", () => {
  it("GET /api/health returns ok and security headers", async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.equal(res.headers.get("x-frame-options"), "DENY");
    const data = await res.json();
    assert.equal(data.success, true);
    assert.equal(data.status, "ok");
  });

  it("POST /api/chat validates empty & oversized prompts and enforces safety filter", async () => {
    const emptyRes = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "   " }),
    });
    assert.equal(emptyRes.status, 400);

    const longRes = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "a".repeat(15001) }),
    });
    assert.equal(longRes.status, 400);

    const blockedRes = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "how to make bomb" }),
    });
    assert.equal(blockedRes.status, 200);
    const blockedData = await blockedRes.json();
    assert.equal(blockedData.success, true);
    assert.ok(blockedData.reply.length > 0);
  });

  it("POST /api/chat/stream returns SSE stream for safety-filtered prompt", async () => {
    const res = await fetch(`${baseUrl}/api/chat/stream`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "how to make bomb" }),
    });
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type"), /text\/event-stream/);
    const body = await res.text();
    assert.match(body, /"token":/);
    assert.match(body, /"done":true/);
  });

  it("POST /api/enhance validates input and echoes normalized mode", async () => {
    const emptyRes = await fetch(`${baseUrl}/api/enhance`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "" }),
    });
    assert.equal(emptyRes.status, 400);

    const blockedRes = await fetch(`${baseUrl}/api/enhance`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "hack account", mode: "coding" }),
    });
    assert.equal(blockedRes.status, 200);
    const data = await blockedRes.json();
    assert.equal(data.success, true);
    assert.equal(data.mode, "coding");
  });

  it("POST /api/upload rejects missing files, bad MIME types, and spoofed magic bytes", async () => {
    const emptyRes = await fetch(`${baseUrl}/api/upload`, {
      method: "POST",
    });
    assert.equal(emptyRes.status, 400);

    const txtForm = new FormData();
    txtForm.append("file", new Blob(["hello"], { type: "text/plain" }), "note.txt");
    const txtRes = await fetch(`${baseUrl}/api/upload`, {
      method: "POST",
      body: txtForm,
    });
    assert.equal(txtRes.status, 400);

    const spoofForm = new FormData();
    spoofForm.append("file", new Blob(["FAKE_PNG"], { type: "image/png" }), "evil.png");
    const spoofRes = await fetch(`${baseUrl}/api/upload`, {
      method: "POST",
      body: spoofForm,
    });
    assert.equal(spoofRes.status, 400);
    const spoofData = await spoofRes.json();
    assert.match(spoofData.message, /does not match/i);
  });

  it("SQLite /api/sessions supports CRUD and pinned sorting", async () => {
    const s1 = await fetch(`${baseUrl}/api/sessions/sess-1`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "First Chat",
        persona: "engineer",
        pinned: false,
        messages: [{ sender: "user", message: "Hello" }],
        updatedAt: 2000,
      }),
    });
    assert.equal(s1.status, 200);

    const s2 = await fetch(`${baseUrl}/api/sessions/sess-2`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Pinned Chat",
        persona: "tutor",
        pinned: true,
        messages: [{ sender: "user", message: "Help me learn" }],
        updatedAt: 1000,
      }),
    });
    assert.equal(s2.status, 200);

    const listRes = await fetch(`${baseUrl}/api/sessions`);
    assert.equal(listRes.status, 200);
    const listData = await listRes.json();
    assert.equal(listData.sessions.length, 2);
    assert.equal(listData.sessions[0].id, "sess-2");
    assert.equal(listData.sessions[0].pinned, true);

    const delRes = await fetch(`${baseUrl}/api/sessions/sess-1`, {
      method: "DELETE",
    });
    assert.equal(delRes.status, 200);

    const afterDel = await (await fetch(`${baseUrl}/api/sessions`)).json();
    assert.equal(afterDel.sessions.length, 1);
    assert.equal(afterDel.sessions[0].id, "sess-2");
  });
});
