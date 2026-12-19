import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import api from "../services/api";

import ChatBubble from "../components/ChatBubble";
import ChatInput from "../components/ChatInput";
import TypingLoader from "../components/TypingLoader";
import ThemeToggle from "../components/ThemeToggle";
import { MAX_FILE_SIZE_BYTES } from "../utils/files";

const EMPTY_CHAT_SUGGESTIONS = [
  "Summarize the difference between REST and GraphQL",
  "Write a clean Python function to parse JSON safely",
  "Help me craft a prompt for system architecture review",
];

function Chat() {
  const location = useLocation();

  const initialPrompt = location.state?.prompt || "";
  const initialImage = location.state?.image || null;
  const initialPdf = location.state?.pdf || null;

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [documentContext, setDocumentContext] = useState(null);

  const messagesRef = useRef([]);
  const documentContextRef = useRef(null);
  const bottomRef = useRef(null);
  const firstLoad = useRef(false);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    documentContextRef.current = documentContext;
  }, [documentContext]);

  useEffect(() => {
    const initialAttachment = initialImage || initialPdf;
    if (!firstLoad.current && (initialPrompt.trim() || initialAttachment)) {
      firstLoad.current = true;
      const starterPrompt =
        initialPrompt.trim() ||
        (initialImage
          ? "Analyze this image in detail."
          : "Summarize this PDF document and list the key points.");

      sendMessage(starterPrompt, initialAttachment);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage(text, file = null) {
    const cleanText = (text || "").trim();
    if (!cleanText && !file) return;

    if (file && file.size > MAX_FILE_SIZE_BYTES) {
      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          message: `⚠️ **${file.name}** exceeds the 20 MB upload limit.`,
        },
      ]);
      return;
    }

    const attachmentType = file
      ? file.type === "application/pdf"
        ? "pdf"
        : "image"
      : null;

    const historySnapshot = messagesRef.current.map((m) => ({
      sender: m.sender,
      message: m.message,
    }));

    const userMsg = {
      sender: "user",
      message: cleanText,
      attachmentName: file?.name || null,
      attachmentType,
    };

    const nextMessages = [...messagesRef.current, userMsg];
    messagesRef.current = nextMessages;
    setMessages(nextMessages);
    setLoading(true);

    try {
      let res;

      if (file) {
        const formData = new FormData();
        formData.append("prompt", cleanText);
        formData.append("file", file);
        formData.append("history", JSON.stringify(historySnapshot));

        res = await api.post("/upload", formData);

        if (res.data?.fileInfo?.type === "pdf") {
          const nextDocCtx = res.data.extractedText
            ? {
                filename: res.data.fileInfo.name,
                pages: res.data.fileInfo.pages,
                text: res.data.extractedText,
              }
            : null;
          documentContextRef.current = nextDocCtx;
          setDocumentContext(nextDocCtx);
        }
      } else {
        res = await api.post("/chat", {
          prompt: cleanText,
          history: historySnapshot,
          documentContext: documentContextRef.current,
        });
      }

      const replyText =
        res.data?.reply || "⚠️ Received an empty response from the server.";

      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          message: replyText,
        },
      ]);
    } catch (err) {
      console.error(err);
      const errMsg =
        err.response?.data?.message ||
        err.message ||
        "Something went wrong. Please check if the backend server is running.";

      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          message: `⚠️ ${errMsg}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleClearChat() {
    messagesRef.current = [];
    documentContextRef.current = null;
    setMessages([]);
    setDocumentContext(null);
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-[#09090B] text-zinc-900 dark:text-white flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-zinc-200 dark:border-zinc-800 bg-white/85 dark:bg-[#09090B]/90 backdrop-blur-xl">
        <div className="max-w-4xl mx-auto h-16 flex items-center justify-between px-4 sm:px-6">
          <Link to="/" className="hover:opacity-90 transition">
            <h1 className="text-2xl font-bold text-cyan-500 dark:text-cyan-400">
              AskAI
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              AI Assistant • Prompt Engineer
            </p>
          </Link>

          <div className="flex items-center gap-2.5">
            {documentContext && (
              <div className="hidden sm:inline-flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 text-xs text-emerald-700 dark:text-emerald-300">
                <span>
                  📄 {documentContext.filename} ({documentContext.pages}p)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    documentContextRef.current = null;
                    setDocumentContext(null);
                  }}
                  className="text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
                  title="Clear active PDF context"
                >
                  ✕
                </button>
              </div>
            )}

            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClearChat}
                disabled={loading}
                className="text-xs px-3 py-2 rounded-xl bg-zinc-200 hover:bg-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 disabled:opacity-50 transition"
              >
                Clear Chat
              </button>
            )}

            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center text-center mt-16 mb-16">
              <div className="w-20 h-20 rounded-full bg-cyan-500/20 flex items-center justify-center text-4xl border border-cyan-500/30">
                🤖
              </div>

              <h2 className="mt-6 text-4xl sm:text-5xl font-bold">
                Welcome to AskAI
              </h2>

              <p className="mt-4 text-zinc-600 dark:text-zinc-400 text-base sm:text-lg max-w-xl leading-7">
                Write your prompt, enhance it with AI, upload PDFs or Images,
                and get accurate answers.
              </p>

              <div className="mt-8 flex flex-wrap justify-center gap-2.5 max-w-2xl">
                {EMPTY_CHAT_SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => sendMessage(suggestion)}
                    className="text-xs sm:text-sm px-4 py-2 rounded-full border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-cyan-400 text-zinc-700 dark:text-zinc-300 transition"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, index) => (
            <ChatBubble
              key={index}
              sender={msg.sender}
              message={msg.message}
              attachmentName={msg.attachmentName}
              attachmentType={msg.attachmentType}
            />
          ))}

          {loading && <TypingLoader />}

          <div ref={bottomRef}></div>
        </div>
      </main>

      {/* Footer */}
      <footer className="sticky bottom-0 border-t border-zinc-200 dark:border-zinc-800 bg-white/85 dark:bg-[#09090B]/90 backdrop-blur-xl">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 sm:py-5">
          <ChatInput onSend={sendMessage} disabled={loading} />
        </div>
      </footer>
    </div>
  );
}

export default Chat;
