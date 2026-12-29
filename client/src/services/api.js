import axios from "axios";

export const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://localhost:5000/api" : "/api");

const api = axios.create({
  baseURL: API_BASE_URL,
});

export async function streamChat({
  prompt,
  history = [],
  documentContext = null,
  persona = "general",
  signal,
  onToken,
}) {
  const response = await fetch(`${API_BASE_URL}/chat/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ prompt, history, documentContext, persona }),
    signal,
  });

  if (!response.ok) {
    let errorMessage = `Request failed (${response.status})`;
    try {
      const errJson = await response.json();
      if (errJson?.message) {
        errorMessage = errJson.message;
      }
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(errorMessage);
  }

  if (!response.body) {
    throw new Error("Streaming is not supported by this browser.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split("\n\n");
    buffer = events.pop() || "";

    for (const rawEvent of events) {
      const lines = rawEvent.split("\n");
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const jsonStr = line.slice(5).trim();
        if (!jsonStr) continue;

        const payload = JSON.parse(jsonStr);
        if (payload.error) {
          throw new Error(payload.error);
        }
        if (payload.token && typeof onToken === "function") {
          onToken(payload.token);
        }
        if (payload.done) {
          return;
        }
      }
    }
  }
}

export async function fetchServerSessions() {
  try {
    const res = await api.get("/sessions");
    return res.data?.success && Array.isArray(res.data.sessions)
      ? res.data.sessions
      : null;
  } catch {
    return null;
  }
}

export async function saveServerSession(session) {
  try {
    await api.put(`/sessions/${encodeURIComponent(session.id)}`, {
      title: session.title,
      persona: session.persona || "general",
      pinned: Boolean(session.pinned),
      messages: (session.messages || []).map((m) => ({
        ...m,
        isStreaming: false,
      })),
      documentContext: session.documentContext || null,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
    });
  } catch {
    // Non-blocking fallback: localStorage keeps working offline
  }
}

export async function deleteServerSession(id) {
  try {
    await api.delete(`/sessions/${encodeURIComponent(id)}`);
  } catch {
    // Non-blocking
  }
}

export default api;
