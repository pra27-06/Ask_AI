import { useState } from "react";
import { useNavigate } from "react-router-dom";
import ComposerMenu from "./ComposerMenu";
import FilePreview from "./FilePreview";
import MicButton from "./MicButton";
import PromptCompareCard from "./PromptCompareCard";
import PromptEnhancerControls from "./PromptEnhancerControls";
import { usePromptEnhancer } from "../hooks/usePromptEnhancer";
import { useSpeechToText } from "../hooks/useSpeechToText";
import { validateAttachment } from "../utils/files";

const STARTER_PROMPTS = [
  "Explain how async/await works in JavaScript with an example",
  "Create a 7-day full-stack React + Node study plan",
  "Review my resume bullet points for clarity and impact",
];

function SearchBox() {
  const navigate = useNavigate();

  const [prompt, setPrompt] = useState("");
  const [image, setImage] = useState(null);
  const [pdf, setPdf] = useState(null);
  const [fileError, setFileError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);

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

  function updatePrompt(nextText) {
    setPrompt(nextText);
    handlePromptInputChange(nextText);
  }

  const { listening, speechError, toggleListening, stopListening } =
    useSpeechToText({
      onTranscript: updatePrompt,
    });

  function applyAttachment(file) {
    const check = validateAttachment(file);
    if (!check.valid) {
      setFileError(check.error);
      return;
    }

    setFileError("");
    if (check.kind === "pdf") {
      setPdf(file);
      setImage(null);
    } else {
      setImage(file);
      setPdf(null);
    }
  }

  function handleDragOver(e) {
    e.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(e) {
    e.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer?.files?.[0];
    if (droppedFile) {
      applyAttachment(droppedFile);
    }
  }

  function handleAskAI() {
    if (!prompt.trim() && !image && !pdf) return;

    stopListening();
    setFileError("");
    resetUndo();
    setLoading(true);

    navigate("/chat", {
      state: {
        prompt: prompt.trim(),
        image,
        pdf,
      },
    });
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleAskAI();
    }
  }

  const activeFile = image || pdf;
  const displayError = fileError || enhanceError || speechError;

  return (
    <div className="w-full flex justify-center px-2 sm:px-6">
      <div className="w-full max-w-4xl">
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`rounded-[30px] border backdrop-blur-2xl shadow-2xl p-5 sm:p-6 transition-all ring-1 ring-black/5 dark:ring-white/10 ${
            isDragging
              ? "border-cyan-400 bg-cyan-500/10 shadow-cyan-500/20"
              : "border-zinc-200/90 dark:border-white/10 bg-white/85 dark:bg-zinc-900/75 focus-within:border-cyan-400/60 focus-within:shadow-cyan-500/10"
          }`}
        >
          <textarea
            rows={4}
            value={prompt}
            onChange={(e) => updatePrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything... click + for files/templates, ✨ to enhance, or 🎙 to speak"
            className={`w-full bg-transparent resize-none outline-none text-zinc-900 dark:text-white text-base sm:text-lg placeholder:text-zinc-400 dark:placeholder:text-zinc-500 transition-opacity ${
              enhancing ? "opacity-60" : "opacity-100"
            }`}
          />

          {isDragging && (
            <p className="mt-2 text-sm text-cyan-500 font-medium">
              Drop your Image or PDF here to attach it...
            </p>
          )}

          {showCompare && (
            <PromptCompareCard
              original={previousPrompt}
              enhanced={enhancedPrompt}
              onClose={toggleCompare}
            />
          )}

          <FilePreview
            file={activeFile}
            onRemove={() => {
              setImage(null);
              setPdf(null);
            }}
          />

          {displayError && (
            <p className="mt-2.5 text-sm text-red-500">{displayError}</p>
          )}

          <div className="mt-4 pt-3 border-t border-zinc-200/70 dark:border-zinc-800/80 flex items-center justify-between gap-3">
            <ComposerMenu
              onImageSelect={applyAttachment}
              onPdfSelect={applyAttachment}
              currentPrompt={prompt}
              onSelectTemplate={(tplPrompt) => {
                resetUndo();
                updatePrompt(tplPrompt);
              }}
              enhanceMode={mode}
              onEnhanceModeChange={setMode}
              autoDetectedCoding={autoDetectedCoding}
              disabled={enhancing || loading}
            />

            <div className="flex items-center gap-2">
              <PromptEnhancerControls
                mode={mode}
                enhancing={enhancing}
                canUndo={canUndo}
                showCompare={showCompare}
                onToggleCompare={toggleCompare}
                canEnhance={Boolean(prompt.trim())}
                onEnhance={() => enhance(prompt, setPrompt)}
                onUndo={() => undo(setPrompt)}
                disabled={loading}
              />

              <MicButton
                listening={listening}
                disabled={enhancing || loading}
                onClick={() => toggleListening(prompt)}
              />

              <button
                type="button"
                onClick={handleAskAI}
                disabled={
                  loading || enhancing || (!prompt.trim() && !activeFile)
                }
                aria-label="Send to AskAI"
                title="Ask AI (Ctrl+Enter)"
                className="w-9 h-9 rounded-full flex items-center justify-center bg-gradient-to-br from-cyan-400 to-sky-500 hover:opacity-95 text-black disabled:opacity-40 transition shadow-lg shadow-cyan-500/25"
              >
                {loading ? (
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
            </div>
          </div>
        </div>

        {/* Starter Prompts */}
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {STARTER_PROMPTS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                resetUndo();
                updatePrompt(sample);
              }}
              className="text-xs px-3.5 py-1.5 rounded-full border border-zinc-200/90 dark:border-zinc-800 bg-white/75 dark:bg-zinc-900/60 hover:border-cyan-400 text-zinc-600 dark:text-zinc-300 backdrop-blur-md transition"
            >
              {sample}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default SearchBox;
