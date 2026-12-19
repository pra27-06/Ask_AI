import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import CodeBlock from "./CodeBlock";

function ChatBubble({
  sender,
  message,
  attachmentName = null,
  attachmentType = null,
}) {
  const [copied, setCopied] = useState(false);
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

  return (
    <div
      className={`flex mb-6 animate-message-in ${
        isUser ? "justify-end" : "justify-start"
      }`}
    >
      <div
        className={`max-w-[88%] sm:max-w-[80%] rounded-3xl px-5 sm:px-6 py-4 sm:py-5 shadow-xl ${
          isUser
            ? "bg-cyan-500 text-black"
            : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-white"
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
                <ol className="list-decimal pl-6 space-y-2 mb-4">{children}</ol>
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

        {!isUser && (
          <div className="flex justify-end mt-4">
            <button
              type="button"
              onClick={handleCopy}
              className="text-xs px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 transition"
            >
              {copied ? "✅ Copied" : "📋 Copy"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default ChatBubble;
