import { useState } from "react";
import AttachmentMenu from "./AttachmentMenu";
import FilePreview from "./FilePreview";
import { validateAttachment } from "../utils/files";

function ChatInput({ onSend, disabled = false }) {
  const [text, setText] = useState("");
  const [attachment, setAttachment] = useState(null);
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  function applyAttachment(file) {
    const check = validateAttachment(file);
    if (!check.valid) {
      setError(check.error);
      return;
    }
    setError("");
    setAttachment(file);
  }

  function handleDragOver(e) {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  }

  function handleDragLeave(e) {
    e.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const droppedFile = e.dataTransfer?.files?.[0];
    if (droppedFile) {
      applyAttachment(droppedFile);
    }
  }

  function handleSend() {
    if (disabled) return;
    if (!text.trim() && !attachment) return;

    const defaultPrompt =
      attachment?.type === "application/pdf"
        ? "Summarize this PDF document and list the key points."
        : "Analyze this image in detail.";

    setError("");
    onSend(text.trim() || defaultPrompt, attachment);
    setText("");
    setAttachment(null);
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`rounded-[26px] border backdrop-blur-xl shadow-2xl p-4 sm:p-5 transition-colors ${
        isDragging
          ? "border-cyan-400 bg-cyan-500/10"
          : "border-zinc-200 dark:border-zinc-700 bg-white/90 dark:bg-zinc-900/85"
      }`}
    >
      <textarea
        rows={3}
        value={text}
        disabled={disabled}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Ask anything, or drag & drop an Image / PDF..."
        className="w-full bg-transparent outline-none resize-none text-zinc-900 dark:text-white text-base sm:text-lg placeholder:text-zinc-400 dark:placeholder:text-zinc-500 disabled:opacity-60"
      />

      <FilePreview file={attachment} onRemove={() => setAttachment(null)} />

      {error && <p className="mt-2 text-xs text-red-500">{error}</p>}

      <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
        <AttachmentMenu
          onImageSelect={applyAttachment}
          onPdfSelect={applyAttachment}
          disabled={disabled}
        />

        <button
          type="button"
          onClick={handleSend}
          disabled={disabled || (!text.trim() && !attachment)}
          className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-semibold disabled:opacity-50 transition"
        >
          {disabled ? "⏳ Sending..." : "🚀 Send"}
        </button>
      </div>
    </div>
  );
}

export default ChatInput;
