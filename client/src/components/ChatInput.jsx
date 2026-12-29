import { useState } from "react";
import AttachmentMenu from "./AttachmentMenu";
import FilePreview from "./FilePreview";
import MicButton from "./MicButton";
import PromptCompareCard from "./PromptCompareCard";
import PromptEnhancerControls from "./PromptEnhancerControls";
import PromptTemplatesMenu from "./PromptTemplatesMenu";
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
        onChange={(e) => updateText(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Ask anything, click 🎙 Mic to speak, enhance your prompt, or drag & drop an Image / PDF..."
        className={`w-full bg-transparent outline-none resize-none text-zinc-900 dark:text-white text-base sm:text-lg placeholder:text-zinc-400 dark:placeholder:text-zinc-500 disabled:opacity-60 transition-opacity ${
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
        <p className="mt-2 text-xs text-red-500">{displayError}</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
        <div className="flex flex-wrap items-center gap-2">
          <AttachmentMenu
            onImageSelect={applyAttachment}
            onPdfSelect={applyAttachment}
            disabled={disabled || enhancing}
          />
          <MicButton
            listening={listening}
            disabled={disabled || enhancing}
            onClick={() => toggleListening(text)}
            compact
          />
          <PromptTemplatesMenu
            currentPrompt={text}
            disabled={disabled || enhancing}
            onSelectTemplate={(tplPrompt) => {
              resetUndo();
              updateText(tplPrompt);
            }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <PromptEnhancerControls
            mode={mode}
            onModeChange={setMode}
            autoDetectedCoding={autoDetectedCoding}
            enhancing={enhancing}
            canUndo={canUndo}
            showCompare={showCompare}
            onToggleCompare={toggleCompare}
            canEnhance={Boolean(text.trim())}
            onEnhance={() => enhance(text, setText)}
            onUndo={() => undo(setText)}
            disabled={disabled}
            compact
          />

          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              className="px-5 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white font-semibold text-sm transition shadow-md shadow-red-500/20"
            >
              ⏹ Stop Generating
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSend}
              disabled={disabled || enhancing || (!text.trim() && !attachment)}
              className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-semibold text-sm disabled:opacity-50 transition"
            >
              {disabled ? "⏳ Sending..." : "🚀 Send"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default ChatInput;
