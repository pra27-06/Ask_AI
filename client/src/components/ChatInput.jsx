import { useState } from "react";
import ComposerMenu from "./ComposerMenu";
import FilePreview from "./FilePreview";
import MicButton from "./MicButton";
import PromptCompareCard from "./PromptCompareCard";
import PromptEnhancerControls from "./PromptEnhancerControls";
import { usePromptEnhancer } from "../hooks/usePromptEnhancer";
import { useSpeechToText } from "../hooks/useSpeechToText";
import { validateAttachment } from "../utils/files";

function ChatInput({
  onSend,
  onStop,
  disabled = false,
  isStreaming = false,
}) {
  const [text, setText] = useState("");
  const [attachment, setAttachment] = useState(null);
  const [fileError, setFileError] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const {
    mode,
    setMode,
    autoDetectedCoding,
    enhancing,
    canUndo,
    previousPrompt,
    enhancedPrompt,
    showCompare,
    toggleCompare,
    enhanceError,
    handlePromptInputChange,
    enhance,
    undo,
    resetUndo,
  } = usePromptEnhancer();

  function updateText(nextText) {
    setText(nextText);
    handlePromptInputChange(nextText);
  }

  const { listening, speechError, toggleListening, stopListening } =
    useSpeechToText({
      onTranscript: updateText,
    });

  function applyAttachment(file) {
    const check = validateAttachment(file);
    if (!check.valid) {
      setFileError(check.error);
      return;
    }
    setFileError("");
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
    if (disabled || enhancing) return;
    if (!text.trim() && !attachment) return;

    const defaultPrompt =
      attachment?.type === "application/pdf"
        ? "Summarize this PDF document and list the key points."
        : "Analyze this image in detail.";

    stopListening();
    setFileError("");
    resetUndo();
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

  const displayError = fileError || enhanceError || speechError;

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`rounded-[28px] border backdrop-blur-2xl shadow-2xl p-3.5 sm:p-4 transition-all ring-1 ring-black/5 dark:ring-white/10 ${
        isDragging
          ? "border-cyan-400 bg-cyan-500/10"
          : "border-zinc-200/90 dark:border-white/10 bg-white/90 dark:bg-zinc-900/80 focus-within:border-cyan-400/60"
      }`}
    >
      <textarea
        rows={2}
        value={text}
        disabled={disabled}
        onChange={(e) => updateText(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Message AskAI..."
        className={`w-full bg-transparent outline-none resize-none text-zinc-900 dark:text-white text-base placeholder:text-zinc-400 dark:placeholder:text-zinc-500 disabled:opacity-60 px-1 transition-opacity ${
          enhancing ? "opacity-60" : "opacity-100"
        }`}
      />

      {showCompare && (
        <PromptCompareCard
          original={previousPrompt}
          enhanced={enhancedPrompt}
          onClose={toggleCompare}
        />
      )}

      <FilePreview file={attachment} onRemove={() => setAttachment(null)} />

      {displayError && (
        <p className="mt-2 text-xs text-red-500 px-1">{displayError}</p>
      )}

      <div className="flex items-center justify-between gap-2 mt-3">
        <ComposerMenu
          onImageSelect={applyAttachment}
          onPdfSelect={applyAttachment}
          currentPrompt={text}
          onSelectTemplate={(tplPrompt) => {
            resetUndo();
            updateText(tplPrompt);
          }}
          enhanceMode={mode}
          onEnhanceModeChange={setMode}
          autoDetectedCoding={autoDetectedCoding}
          disabled={disabled || enhancing}
        />

        <div className="flex items-center gap-2">
          <PromptEnhancerControls
            mode={mode}
            enhancing={enhancing}
            canUndo={canUndo}
            showCompare={showCompare}
            onToggleCompare={toggleCompare}
            canEnhance={Boolean(text.trim())}
            onEnhance={() => enhance(text, setText)}
            onUndo={() => undo(setText)}
            disabled={disabled}
          />

          <MicButton
            listening={listening}
            disabled={disabled || enhancing}
            onClick={() => toggleListening(text)}
          />

          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop generating"
              title="Stop generating"
              className="w-9 h-9 rounded-full flex items-center justify-center bg-red-500 hover:bg-red-600 text-white transition shadow-md shadow-red-500/20"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <rect x="4" y="4" width="16" height="16" rx="2" />
              </svg>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSend}
              disabled={disabled || enhancing || (!text.trim() && !attachment)}
              aria-label="Send message"
              title="Send message"
              className="w-9 h-9 rounded-full flex items-center justify-center bg-cyan-500 hover:bg-cyan-400 text-black disabled:opacity-40 transition"
            >
              {disabled ? (
                <span
                  className="w-4 h-4 rounded-full border-2 border-black/30 border-t-black animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 19V5" />
                  <path d="m5 12 7-7 7 7" />
                </svg>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default ChatInput;
