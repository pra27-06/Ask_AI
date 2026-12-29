const SESSIONS_KEY = "askai-sessions";
const ACTIVE_SESSION_KEY = "askai-active-session-id";

export const PERSONA_OPTIONS = [
  { id: "general", label: "General" },
  { id: "engineer", label: "Senior Engineer" },
  { id: "tutor", label: "Patient Tutor" },
  { id: "career", label: "Career Coach" },
];

export function createSessionId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `chat_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createMessageId(prefix = "msg") {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function nowMs() {
  return Date.now();
}

export function createEmptySession() {
  const now = Date.now();
  return {
    id: createSessionId(),
    title: "New Chat",
    persona: "general",
    pinned: false,
    messages: [],
    documentContext: null,
    createdAt: now,
    updatedAt: now,
  };
}

export function deriveSessionTitle(messages = []) {
  const firstUserMsg = messages.find(
    (m) =>
      m?.sender === "user" && typeof m.message === "string" && m.message.trim()
  );

  if (!firstUserMsg) return "New Chat";

  const singleLine = firstUserMsg.message.trim().replace(/\s+/g, " ");
  return singleLine.length > 42 ? `${singleLine.slice(0, 42)}…` : singleLine;
}

export function sortSessions(sessions = []) {
  return [...sessions].sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) {
      return a.pinned ? -1 : 1;
    }
    return (b.updatedAt || 0) - (a.updatedAt || 0);
  });
}

export function loadSessions() {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return sortSessions(
      parsed
        .filter((s) => s && typeof s.id === "string" && Array.isArray(s.messages))
        .map((s) => ({
          ...s,
          title: s.title || deriveSessionTitle(s.messages),
          persona: s.persona || "general",
          pinned: Boolean(s.pinned),
          messages: s.messages.map((m) => ({ ...m, isStreaming: false })),
        }))
    );
  } catch {
    return [];
  }
}

export function saveSessions(sessions) {
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch {
    try {
      const compact = sessions.map((s) => ({
        ...s,
        documentContext: s.documentContext
          ? { ...s.documentContext, text: "" }
          : null,
      }));
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(compact));
    } catch {
      // Ignore storage errors silently
    }
  }
}

export function loadActiveSessionId() {
  try {
    return localStorage.getItem(ACTIVE_SESSION_KEY);
  } catch {
    return null;
  }
}

export function saveActiveSessionId(id) {
  try {
    if (id) {
      localStorage.setItem(ACTIVE_SESSION_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function exportSessionToMarkdown(session) {
  if (!session) return;

  const lines = [
    `# ${session.title || "AskAI Conversation"}`,
    "",
    `- **Persona:** ${session.persona || "general"}`,
    `- **Exported:** ${new Date().toLocaleString()}`,
    "",
    "---",
    "",
  ];

  for (const msg of session.messages || []) {
    const label = msg.sender === "user" ? "## You" : "## AskAI";
    lines.push(label);
    if (msg.attachmentName) {
      lines.push(`*Attachment: ${msg.attachmentName}*`);
    }
    lines.push("");
    lines.push(msg.message || "");
    lines.push("");
  }

  const blob = new Blob([lines.join("\n")], {
    type: "text/markdown;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const safeName = (session.title || "askai-chat")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  link.href = url;
  link.download = `${safeName || "askai-chat"}.md`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
