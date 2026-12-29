import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AttachmentMenu from "./AttachmentMenu";
import FilePreview from "./FilePreview";
import MicButton from "./MicButton";
import PromptCompareCard from "./PromptCompareCard";
import PromptEnhancerControls from "./PromptEnhancerControls";
import PromptTemplatesMenu from "./PromptTemplatesMenu";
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
    <div className="w-full flex justify-center px-4 sm:px-6 py-6">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`w-full max-w-5xl rounded-[28px] border backdrop-blur-xl shadow-2xl p-6 sm:p-8 transition-colors ${
          isDragging
            ? "border-cyan-400 bg-cyan-500/10"
            : "border-zinc-200 dark:border-zinc-700/80 bg-white/85 dark:bg-[#111827]/85"
        }`}
      >
        <textarea
          rows={6}
          value={prompt}
          onChange={(e) => updatePrompt(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Describe your idea, click 🎙 Mic to speak, pick a style & ✨ Enhance Prompt, or drop an Image / PDF..."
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
          <p className="mt-3 text-sm text-red-500">{displayError}</p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <AttachmentMenu
              onImageSelect={applyAttachment}
              onPdfSelect={applyAttachment}
              disabled={enhancing || loading}
            />
            <MicButton
              listening={listening}
              disabled={enhancing || loading}
              onClick={() => toggleListening(prompt)}
            />
            <PromptTemplatesMenu
              currentPrompt={prompt}
              disabled={enhancing || loading}
              onSelectTemplate={(tplPrompt) => {
                resetUndo();
                updatePrompt(tplPrompt);
              }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <PromptEnhancerControls
              mode={mode}
              onModeChange={setMode}
              autoDetectedCoding={autoDetectedCoding}
              enhancing={enhancing}
              canUndo={canUndo}
              showCompare={showCompare}
              onToggleCompare={toggleCompare}
              canEnhance={Boolean(prompt.trim())}
              onEnhance={() => enhance(prompt, setPrompt)}
              onUndo={() => undo(setPrompt)}
              disabled={loading}
            />

            <button
              type="button"
              onClick={handleAskAI}
              disabled={loading || enhancing || (!prompt.trim() && !activeFile)}
              className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-semibold disabled:opacity-50 transition-all duration-200 shadow-lg shadow-cyan-500/20"
            >
              {loading ? "🚀 Loading..." : "🚀 Ask AI"}
            </button>
          </div>
        </div>

        {/* Starter Prompts */}
        <div className="mt-6 flex flex-wrap gap-2">
          {STARTER_PROMPTS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                resetUndo();
                updatePrompt(sample);
              }}
              className="text-xs px-3 py-1.5 rounded-full border border-zinc-200 dark:border-zinc-700 bg-zinc-100/80 dark:bg-zinc-800/70 hover:border-cyan-400 text-zinc-700 dark:text-zinc-300 transition"
            >
              {sample}
            </button>
          ))}
        </div>

        <div className="mt-6 border-t border-zinc-200 dark:border-zinc-700/80 pt-5">
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-3">
            💡 Tips • Press Ctrl+Enter to send • Use 🎙 Mic to dictate commands
          </p>

          <div className="grid md:grid-cols-3 gap-3">
            <div className="rounded-xl bg-zinc-100/80 dark:bg-zinc-800/70 p-3.5 border border-zinc-200 dark:border-zinc-700">
              <p className="text-purple-600 dark:text-purple-400 font-semibold">
                Smart Prompt Enhancer
              </p>
              <p className="text-zinc-600 dark:text-zinc-400 text-sm mt-1">
                Auto-detects coding prompts, compares before/after, and saves templates.
              </p>
            </div>

            <div className="rounded-xl bg-zinc-100/80 dark:bg-zinc-800/70 p-3.5 border border-zinc-200 dark:border-zinc-700">
              <p className="text-emerald-600 dark:text-emerald-400 font-semibold">
                Voice &amp; Multimodal Files
              </p>
              <p className="text-zinc-600 dark:text-zinc-400 text-sm mt-1">
                Speak commands with Mic or upload Images &amp; text/scanned PDFs.
              </p>
            </div>

            <div className="rounded-xl bg-zinc-100/80 dark:bg-zinc-800/70 p-3.5 border border-zinc-200 dark:border-zinc-700">
              <p className="text-cyan-600 dark:text-cyan-400 font-semibold">
                Real-Time Streaming
              </p>
              <p className="text-zinc-600 dark:text-zinc-400 text-sm mt-1">
                Watch Gemini 2.5 Flash stream Markdown &amp; code with Edit &amp; Regenerate.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SearchBox;
