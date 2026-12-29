import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import api, {
  deleteServerSession,
  fetchServerSessions,
  saveServerSession,
  streamChat,
} from "../services/api";

import BrandLogo from "../components/BrandLogo";
import ChatBubble from "../components/ChatBubble";
import ChatInput from "../components/ChatInput";
import ChatSidebar from "../components/ChatSidebar";
import TypingLoader from "../components/TypingLoader";
import ThemeToggle from "../components/ThemeToggle";
import { MAX_FILE_SIZE_BYTES } from "../utils/files";
import {
  PERSONA_OPTIONS,
  createEmptySession,
  createMessageId,
  deriveSessionTitle,
  exportSessionToMarkdown,
  loadActiveSessionId,
  loadSessions,
  nowMs,
  saveActiveSessionId,
  saveSessions,
  sortSessions,
} from "../utils/chatStorage";

const EMPTY_CHAT_SUGGESTIONS = [
  "Summarize the difference between REST and GraphQL",
  "Write a clean Python function to parse JSON safely",
  "Help me craft a prompt for system architecture review",
];

function getInitialChatState(hasIncomingNavState) {
  const saved = loadSessions();

  if (hasIncomingNavState) {
    const fresh = createEmptySession();
    return {
      sessions: sortSessions([fresh, ...saved]),
      activeId: fresh.id,
    };
  }

  if (saved.length > 0) {
    const savedActive = loadActiveSessionId();
    const validActive = saved.some((s) => s.id === savedActive)
      ? savedActive
      : saved[0].id;
    return {
      sessions: sortSessions(saved),
      activeId: validActive,
    };
  }

  const initial = createEmptySession();
  return {
    sessions: [initial],
    activeId: initial.id,
  };
}

function Chat() {
  const location = useLocation();
  const initialPrompt = location.state?.prompt || "";
  const initialImage = location.state?.image || null;
  const initialPdf = location.state?.pdf || null;
  const hasIncomingNavState = Boolean(
    initialPrompt.trim() || initialImage || initialPdf
  );

  const [initialState] = useState(() =>
    getInitialChatState(hasIncomingNavState)
  );
  const [sessions, setSessions] = useState(initialState.sessions);
  const [activeSessionId, setActiveSessionId] = useState(initialState.activeId);

  const [loading, setLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [hasFirstToken, setHasFirstToken] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 768 : true
  );

  const sessionsRef = useRef(sessions);
  const activeSessionIdRef = useRef(activeSessionId);
  const abortControllerRef = useRef(null);
  const mainScrollRef = useRef(null);
  const firstLoadRef = useRef(false);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) || sessions[0];
  const messages = activeSession?.messages || [];
  const documentContext = activeSession?.documentContext || null;
  const activePersona = activeSession?.persona || "general";

  function updateSessionById(
    sessionId,
    updater,
    { persistRemote = false } = {}
  ) {
    let targetAfterUpdate = null;
    setSessions((prev) => {
      const updated = sortSessions(
        prev.map((session) => {
          if (session.id !== sessionId) return session;
          targetAfterUpdate = updater(session);
          return targetAfterUpdate;
        })
      );
      sessionsRef.current = updated;
      return updated;
    });

    if (
      persistRemote &&
      targetAfterUpdate &&
      targetAfterUpdate.messages.length > 0
    ) {
      saveServerSession(targetAfterUpdate);
    }
  }

  function handleNewChat() {
    if (loading || isStreaming) return;
    const fresh = createEmptySession();
    setSessions((prev) => sortSessions([fresh, ...prev]));
    setActiveSessionId(fresh.id);
  }

  function handleSelectSession(sessionId) {
    if (loading || isStreaming) return;
    setActiveSessionId(sessionId);
  }

  function handleDeleteSession(sessionId) {
    if ((loading || isStreaming) && sessionId === activeSessionId) return;

    deleteServerSession(sessionId);

    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== sessionId);
      if (remaining.length === 0) {
        const fresh = createEmptySession();
        setActiveSessionId(fresh.id);
        return [fresh];
      }

      if (sessionId === activeSessionId) {
        setActiveSessionId(remaining[0].id);
      }

      return sortSessions(remaining);
    });
  }

  function handleRenameSession(sessionId, newTitle) {
    updateSessionById(
      sessionId,
      (s) => ({
        ...s,
        title: newTitle,
        updatedAt: nowMs(),
      }),
      { persistRemote: true }
    );
  }

  function handleTogglePinSession(sessionId) {
    updateSessionById(
      sessionId,
      (s) => ({
        ...s,
        pinned: !s.pinned,
      }),
      { persistRemote: true }
    );
  }

  function handleClearCurrentChat() {
    if (loading || isStreaming || !activeSession) return;
    deleteServerSession(activeSession.id);
    updateSessionById(activeSession.id, (s) => ({
      ...s,
      title: "New Chat",
      messages: [],
      documentContext: null,
      updatedAt: nowMs(),
    }));
  }

  function handleStopGenerating() {
    abortControllerRef.current?.abort();
  }

  async function streamReplyIntoSession({
    sessionId,
    prompt,
    historySnapshot,
    baseMessages,
    documentContext: docCtx,
    persona,
  }) {
    const assistantMsgId = createMessageId("ai");
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const startedAt = nowMs();

    updateSessionById(sessionId, (s) => {
      const nextMessages = [
        ...baseMessages,
        {
          id: assistantMsgId,
          sender: "ai",
          message: "",
          isStreaming: true,
        },
      ];
      return {
        ...s,
        title:
          s.title && s.title !== "New Chat"
            ? s.title
            : deriveSessionTitle(nextMessages),
        messages: nextMessages,
        updatedAt: nowMs(),
      };
    });

    setLoading(true);
    setIsStreaming(true);
    setHasFirstToken(false);

    try {
      let receivedAnyToken = false;

      await streamChat({
        prompt,
        history: historySnapshot,
        documentContext: docCtx,
        persona,
        signal: controller.signal,
        onToken: (token) => {
          if (!receivedAnyToken) {
            receivedAnyToken = true;
            setHasFirstToken(true);
          }

          updateSessionById(sessionId, (s) => ({
            ...s,
            messages: s.messages.map((m) =>
              m.id === assistantMsgId
                ? { ...m, message: `${m.message}${token}` }
                : m
            ),
            updatedAt: nowMs(),
          }));
        },
      });
    } catch (err) {
      if (err.name !== "AbortError") {
        console.error(err);
        const errMsg =
          err.message ||
          "Something went wrong. Please check if the backend server is running.";

        updateSessionById(sessionId, (s) => ({
          ...s,
          messages: s.messages.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  message: m.message
                    ? `${m.message}\n\n⚠️ ${errMsg}`
                    : `⚠️ ${errMsg}`,
                }
              : m
          ),
          updatedAt: nowMs(),
        }));
      }
    } finally {
      const elapsedMs = Math.max(0, nowMs() - startedAt);

      updateSessionById(
        sessionId,
        (s) => ({
          ...s,
          messages: s.messages
            .map((m) =>
              m.id === assistantMsgId
                ? { ...m, isStreaming: false, durationMs: elapsedMs }
                : m
            )
            .filter(
              (m) => m.id !== assistantMsgId || m.message.trim().length > 0
            ),
          updatedAt: nowMs(),
        }),
        { persistRemote: true }
      );

      abortControllerRef.current = null;
      setLoading(false);
      setIsStreaming(false);
      setHasFirstToken(false);
    }
  }

  async function sendMessage(text, file = null) {
    const cleanText = (text || "").trim();
    if (!cleanText && !file) return;

    const targetSessionId = activeSessionIdRef.current;
    const currentSession =
      sessionsRef.current.find((s) => s.id === targetSessionId) ||
      sessionsRef.current[0];

    if (!currentSession) return;

    if (file && file.size > MAX_FILE_SIZE_BYTES) {
      updateSessionById(currentSession.id, (s) => ({
        ...s,
        messages: [
          ...s.messages,
          {
            sender: "ai",
            message: `⚠️ **${file.name}** exceeds the 20 MB upload limit.`,
          },
        ],
        updatedAt: nowMs(),
      }));
      return;
    }

    const attachmentType = file
      ? file.type === "application/pdf"
        ? "pdf"
        : "image"
      : null;

    const historySnapshot = currentSession.messages.map((m) => ({
      sender: m.sender,
      message: m.message,
    }));

    const userMsg = {
      sender: "user",
      message: cleanText,
      attachmentName: file?.name || null,
      attachmentType,
    };

    if (file) {
      const startedAt = nowMs();

      updateSessionById(currentSession.id, (s) => {
        const nextMessages = [...s.messages, userMsg];
        return {
          ...s,
          title:
            s.title && s.title !== "New Chat"
              ? s.title
              : deriveSessionTitle(nextMessages),
          messages: nextMessages,
          updatedAt: nowMs(),
        };
      });

      setLoading(true);
      setHasFirstToken(false);

      try {
        const formData = new FormData();
        formData.append("prompt", cleanText);
        formData.append("file", file);
        formData.append("history", JSON.stringify(historySnapshot));

        const res = await api.post("/upload", formData);
        const elapsedMs = Math.max(0, nowMs() - startedAt);

        const nextDocCtx =
          res.data?.fileInfo?.type === "pdf"
            ? res.data.extractedText
              ? {
                  filename: res.data.fileInfo.name,
                  pages: res.data.fileInfo.pages,
                  text: res.data.extractedText,
                }
              : null
            : currentSession.documentContext;

        const replyText =
          res.data?.reply || "⚠️ Received an empty response from the server.";

        updateSessionById(
          currentSession.id,
          (s) => ({
            ...s,
            documentContext: nextDocCtx,
            messages: [
              ...s.messages,
              { sender: "ai", message: replyText, durationMs: elapsedMs },
            ],
            updatedAt: nowMs(),
          }),
          { persistRemote: true }
        );
      } catch (err) {
        console.error(err);
        const errMsg =
          err.response?.data?.message ||
          err.message ||
          "Something went wrong. Please check if the backend server is running.";

        updateSessionById(
          currentSession.id,
          (s) => ({
            ...s,
            messages: [...s.messages, { sender: "ai", message: `⚠️ ${errMsg}` }],
            updatedAt: nowMs(),
          }),
          { persistRemote: true }
        );
      } finally {
        setLoading(false);
      }

      return;
    }

    await streamReplyIntoSession({
      sessionId: currentSession.id,
      prompt: cleanText,
      historySnapshot,
      baseMessages: [...currentSession.messages, userMsg],
      documentContext: currentSession.documentContext,
      persona: currentSession.persona || "general",
    });
  }

  async function handleRegenerate(aiMsgIndex) {
    if (loading || isStreaming || !activeSession) return;

    let userIndex = -1;
    for (let i = aiMsgIndex - 1; i >= 0; i--) {
      if (activeSession.messages[i]?.sender === "user") {
        userIndex = i;
        break;
      }
    }
    if (userIndex === -1) return;

    const targetUserMsg = activeSession.messages[userIndex];
    const baseMessages = activeSession.messages.slice(0, userIndex + 1);
    const historySnapshot = activeSession.messages
      .slice(0, userIndex)
      .map((m) => ({ sender: m.sender, message: m.message }));

    await streamReplyIntoSession({
      sessionId: activeSession.id,
      prompt: targetUserMsg.message,
      historySnapshot,
      baseMessages,
      documentContext: activeSession.documentContext,
      persona: activeSession.persona || "general",
    });
  }

  async function handleEditUserMessage(userIndex, newText) {
    if (loading || isStreaming || !activeSession) return;
    const original = activeSession.messages[userIndex];
    if (!original || original.sender !== "user") return;

    const editedUserMsg = { ...original, message: newText };
    const baseMessages = [
      ...activeSession.messages.slice(0, userIndex),
      editedUserMsg,
    ];
    const historySnapshot = activeSession.messages
      .slice(0, userIndex)
      .map((m) => ({ sender: m.sender, message: m.message }));

    await streamReplyIntoSession({
      sessionId: activeSession.id,
      prompt: newText,
      historySnapshot,
      baseMessages,
      documentContext: activeSession.documentContext,
      persona: activeSession.persona || "general",
    });
  }

  useEffect(() => {
    sessionsRef.current = sessions;
    saveSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    activeSessionIdRef.current = activeSessionId;
    saveActiveSessionId(activeSessionId);
  }, [activeSessionId]);

  // Hydrate from SQLite backend if localStorage had no prior conversations
  useEffect(() => {
    if (hasIncomingNavState) return;
    let cancelled = false;
    fetchServerSessions().then((serverSessions) => {
      if (cancelled || !serverSessions || serverSessions.length === 0) return;
      const localNonEmpty = sessionsRef.current.some(
        (s) => s.messages.length > 0
      );
      if (!localNonEmpty) {
        const sorted = sortSessions(serverSessions);
        setSessions(sorted);
        setActiveSessionId(sorted[0].id);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [hasIncomingNavState]);

  useEffect(() => {
    if (!firstLoadRef.current && hasIncomingNavState) {
      firstLoadRef.current = true;
      const initialAttachment = initialImage || initialPdf;
      const starterPrompt =
        initialPrompt.trim() ||
        (initialImage
          ? "Analyze this image in detail."
          : "Summarize this PDF document and list the key points.");

      window.history.replaceState({}, "");
      sendMessage(starterPrompt, initialAttachment);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = mainScrollRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [messages.length, loading, isStreaming]);

  return (
    <div className="fixed inset-0 h-dvh w-screen bg-[#f4f7fb] dark:bg-[#05070e] text-zinc-900 dark:text-white flex overflow-hidden">
      {/* Subtle Ambient Background */}
      <div className="pointer-events-none absolute inset-0 bg-grid-pattern opacity-60" />
      <div className="pointer-events-none absolute -top-40 right-1/4 w-[480px] h-[360px] rounded-full bg-cyan-500/12 blur-[150px]" />
      <div className="pointer-events-none absolute bottom-[-160px] left-1/3 w-[440px] h-[340px] rounded-full bg-purple-600/12 blur-[150px]" />

      <ChatSidebar
        sessions={sessions}
        activeSessionId={activeSession?.id}
        isOpen={sidebarOpen}
        onCloseMobile={() => setSidebarOpen(false)}
        onNewChat={handleNewChat}
        onSelectSession={handleSelectSession}
        onDeleteSession={handleDeleteSession}
        onRenameSession={handleRenameSession}
        onTogglePinSession={handleTogglePinSession}
        disabled={loading || isStreaming}
      />

      <div className="relative z-10 flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Header */}
        <header className="sticky top-0 z-30 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/75 dark:bg-zinc-950/75 backdrop-blur-2xl shrink-0">
          <div className="max-w-4xl mx-auto h-16 flex items-center justify-between px-4 sm:px-6 gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen((prev) => !prev)}
                aria-label={sidebarOpen ? "Collapse sidebar" : "Open sidebar"}
                title={sidebarOpen ? "Collapse sidebar" : "Open sidebar"}
                className="p-2 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80 hover:border-cyan-400/60 text-zinc-700 dark:text-zinc-200 transition"
              >
                ☰
              </button>

              <Link to="/" className="hover:opacity-90 transition truncate">
                <BrandLogo size={26} />
              </Link>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {documentContext && (
                <div className="hidden md:inline-flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1.5 text-xs text-emerald-700 dark:text-emerald-300">
                  <span className="truncate max-w-[140px]">
                    📄 {documentContext.filename} ({documentContext.pages}p)
                  </span>
                  <button
                    type="button"
                    disabled={loading || isStreaming}
                    onClick={() =>
                      updateSessionById(
                        activeSession.id,
                        (s) => ({
                          ...s,
                          documentContext: null,
                          updatedAt: nowMs(),
                        }),
                        { persistRemote: true }
                      )
                    }
                    className="text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white disabled:opacity-40"
                    title="Clear active PDF context"
                  >
                    ✕
                  </button>
                </div>
              )}

              <select
                value={activePersona}
                disabled={loading || isStreaming}
                aria-label="Assistant persona"
                title="Assistant persona"
                onChange={(e) =>
                  updateSessionById(
                    activeSession.id,
                    (s) => ({
                      ...s,
                      persona: e.target.value,
                    }),
                    { persistRemote: activeSession.messages.length > 0 }
                  )
                }
                className="text-xs px-2.5 py-1.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 outline-none focus:border-cyan-400 disabled:opacity-50"
              >
                {PERSONA_OPTIONS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>

              {messages.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => exportSessionToMarkdown(activeSession)}
                    disabled={loading || isStreaming}
                    title="Export conversation as Markdown"
                    className="hidden sm:inline-flex text-xs px-3 py-1.5 rounded-xl bg-zinc-200 hover:bg-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 disabled:opacity-50 transition"
                  >
                    ⬇ Export
                  </button>

                  <button
                    type="button"
                    onClick={handleClearCurrentChat}
                    disabled={loading || isStreaming}
                    className="text-xs px-3 py-1.5 rounded-xl bg-zinc-200 hover:bg-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 disabled:opacity-50 transition"
                  >
                    Clear
                  </button>
                </>
              )}

              <ThemeToggle />
            </div>
          </div>
        </header>

        <main ref={mainScrollRef} className="flex-1 overflow-y-auto">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center text-center mt-8 sm:mt-14 mb-10">
                <div className="p-1.5 rounded-3xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 border border-white/10 shadow-2xl">
                  <BrandLogo size={64} showText={false} />
                </div>

                <h2 className="mt-6 text-3xl sm:text-5xl font-black tracking-tight">
                  How can{" "}
                  <span className="bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">
                    AskAI
                  </span>{" "}
                  help?
                </h2>

                <p className="mt-3 text-zinc-600 dark:text-zinc-400 text-base sm:text-lg max-w-xl leading-7">
                  Click <span className="font-semibold text-zinc-800 dark:text-zinc-200">+</span> for files or templates,{" "}
                  <span className="font-semibold text-purple-500">✨</span> to sharpen rough prompts, or{" "}
                  <span className="font-semibold text-cyan-500">🎙</span> to speak.
                </p>

                <div className="mt-8 grid sm:grid-cols-3 gap-3 w-full max-w-3xl text-left">
                  {EMPTY_CHAT_SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => sendMessage(suggestion)}
                      className="rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white/75 dark:bg-zinc-900/65 hover:border-cyan-400/60 backdrop-blur-xl p-4 text-xs sm:text-sm text-zinc-700 dark:text-zinc-200 transition shadow-sm hover:-translate-y-0.5"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, index) => {
              if (msg.isStreaming && !msg.message) return null;
              return (
                <ChatBubble
                  key={msg.id || index}
                  sender={msg.sender}
                  message={msg.message}
                  attachmentName={msg.attachmentName}
                  attachmentType={msg.attachmentType}
                  isStreaming={Boolean(msg.isStreaming)}
                  durationMs={msg.durationMs}
                  disabled={loading || isStreaming}
                  onRegenerate={
                    msg.sender === "ai" && !msg.isStreaming
                      ? () => handleRegenerate(index)
                      : undefined
                  }
                  onEdit={
                    msg.sender === "user"
                      ? (newText) => handleEditUserMessage(index, newText)
                      : undefined
                  }
                />
              );
            })}

            {loading && !hasFirstToken && <TypingLoader />}
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-zinc-200/70 dark:border-zinc-800/70 bg-white/60 dark:bg-zinc-950/60 backdrop-blur-2xl shrink-0">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4">
            <ChatInput
              onSend={sendMessage}
              onStop={handleStopGenerating}
              disabled={loading || isStreaming}
              isStreaming={isStreaming}
            />
          </div>
        </footer>
      </div>
    </div>
  );
}

export default Chat;
