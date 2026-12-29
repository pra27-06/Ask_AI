import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import BrandLogo from "./BrandLogo";
import CodeBlock from "./CodeBlock";

function countWords(text) {
  if (!text || typeof text !== "string") return 0;
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function ChatBubble({
  sender,
  message,
  attachmentName = null,
  attachmentType = null,
  isStreaming = false,
  durationMs = null,
  onRegenerate,
  onEdit,
  disabled = false,
}) {
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editDraft, setEditDraft] = useState(message);
  const isUser = sender === "user";

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error(err);
    }
  }

  function handleSaveEdit() {
    const clean = editDraft.trim();
    if (!clean) return;
    setEditing(false);
    if (clean !== message) {
      onEdit?.(clean);
    }
  }

  const wordCount = !isUser && !isStreaming ? countWords(message) : 0;

  return (
    <div
      className={`group flex items-start gap-3 mb-6 animate-message-in ${
        isUser ? "justify-end" : "justify-start"
      }`}
    >
      {!isUser && (
        <div className="hidden sm:block mt-1 shrink-0">
          <BrandLogo size={28} showText={false} />
        </div>
      )}

      <div
        className={`max-w-[92%] sm:max-w-[82%] rounded-3xl px-5 sm:px-6 py-4 sm:py-5 shadow-xl ${
          isUser
            ? "bg-gradient-to-br from-cyan-400 to-sky-500 text-black shadow-cyan-500/15"
            : "bg-white/85 dark:bg-zinc-900/75 backdrop-blur-xl border border-zinc-200/90 dark:border-white/10 ring-1 ring-black/5 dark:ring-white/5 text-zinc-900 dark:text-white"
        }`}
      >
        {attachmentName && (
          <div
            className={`mb-3 inline-flex items-center gap-2 rounded-xl px-3 py-1 text-xs font-medium ${
              isUser
                ? "bg-black/15 text-black"
                : "bg-zinc-100 dark:bg-zinc-800 text-cyan-700 dark:text-cyan-300 border border-zinc-200 dark:border-zinc-700"
            }`}
          >
            <span>{attachmentType === "pdf" ? "📄" : "🖼"}</span>
            <span>{attachmentName}</span>
          </div>
        )}

        {editing ? (
          <div className="space-y-2 min-w-[240px] sm:min-w-[340px]">
            <textarea
              rows={3}
              value={editDraft}
              onChange={(e) => setEditDraft(e.target.value)}
              className="w-full rounded-xl bg-white/90 text-zinc-900 p-3 text-sm outline-none resize-y"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditDraft(message);
                  setEditing(false);
                }}
                className="text-xs px-3 py-1.5 rounded-lg bg-black/15 hover:bg-black/25 text-black font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="text-xs px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-medium"
              >
                Save &amp; Resend
              </button>
            </div>
          </div>
        ) : (
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              code({ className, children }) {
                const match = /language-(\w+)/.exec(className || "");
                const codeText = String(children).replace(/\n$/, "");
                const isBlock = Boolean(match) || codeText.includes("\n");

                return isBlock ? (
                  <CodeBlock language={match?.[1] || "text"} value={codeText} />
                ) : (
                  <code
                    className={`px-2 py-0.5 rounded text-sm ${
                      isUser
                        ? "bg-black/15 text-black"
                        : "bg-zinc-100 dark:bg-zinc-800 text-cyan-700 dark:text-cyan-300"
                    }`}
                  >
                    {children}
                  </code>
                );
              },

              pre({ children }) {
                return children;
              },

              p({ children }) {
                return (
                  <p className="leading-7 text-[16px] mb-3 last:mb-0">
                    {children}
                  </p>
                );
              },

              ul({ children }) {
                return (
                  <ul className="list-disc pl-6 space-y-2 mb-4">{children}</ul>
                );
              },

              ol({ children }) {
                return (
                  <ol className="list-decimal pl-6 space-y-2 mb-4">
                    {children}
                  </ol>
                );
              },

              h1({ children }) {
                return <h1 className="text-2xl font-bold mb-3">{children}</h1>;
              },

              h2({ children }) {
                return <h2 className="text-xl font-bold mb-3">{children}</h2>;
              },

              h3({ children }) {
                return (
                  <h3 className="text-lg font-semibold mb-2">{children}</h3>
                );
              },

              blockquote({ children }) {
                return (
                  <blockquote className="border-l-4 border-cyan-500 pl-4 italic text-zinc-600 dark:text-zinc-300 my-4">
                    {children}
                  </blockquote>
                );
              },

              table({ children }) {
                return (
                  <div className="overflow-x-auto my-4">
                    <table className="min-w-full border border-zinc-300 dark:border-zinc-700">
                      {children}
                    </table>
                  </div>
                );
              },

              th({ children }) {
                return (
                  <th className="border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 px-4 py-2 text-left">
                    {children}
                  </th>
                );
              },

              td({ children }) {
                return (
                  <td className="border border-zinc-300 dark:border-zinc-700 px-4 py-2">
                    {children}
                  </td>
                );
              },
            }}
          >
            {message}
          </ReactMarkdown>
        )}

        {isStreaming && (
          <span
            className="inline-block w-2 h-4 ml-1 align-middle bg-cyan-400 animate-pulse rounded-xs"
            aria-label="Streaming response"
          />
        )}

        {isUser && !editing && onEdit && !disabled && !attachmentName && (
          <div className="hidden group-hover:flex group-focus-within:flex justify-end mt-2">
            <button
              type="button"
              onClick={() => {
                setEditDraft(message);
                setEditing(true);
              }}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-black/15 hover:bg-black/25 text-black font-medium transition"
            >
              ✏️ Edit
            </button>
          </div>
        )}

        {!isUser && !isStreaming && message && (
          <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-2.5 border-t border-zinc-200/70 dark:border-zinc-800/80">
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {durationMs ? `${(durationMs / 1000).toFixed(1)}s • ` : ""}
              {wordCount} {wordCount === 1 ? "word" : "words"}
            </span>

            <div className="flex items-center gap-2">
              {onRegenerate && (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={onRegenerate}
                  className="text-xs px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 disabled:opacity-40 transition"
                >
                  ↻ Regenerate
                </button>
              )}

              <button
                type="button"
                onClick={handleCopy}
                className="text-xs px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 transition"
              >
                {copied ? "✅ Copied" : "📋 Copy"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ChatBubble;
