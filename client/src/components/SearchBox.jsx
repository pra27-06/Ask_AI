import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import AttachmentMenu from "./AttachmentMenu";
import FilePreview from "./FilePreview";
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
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const [enhancing, setEnhancing] = useState(false);
  const [loading, setLoading] = useState(false);

  function applyAttachment(file) {
    const check = validateAttachment(file);
    if (!check.valid) {
      setError(check.error);
      return;
    }

    setError("");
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

  async function handleEnhance() {
    if (!prompt.trim()) return;

    try {
      setError("");
      setEnhancing(true);

      const res = await api.post("/enhance", { prompt });

      if (res.data?.success && res.data?.enhanced) {
        setPrompt(res.data.enhanced);
      } else {
        setError(res.data?.message || "Unable to enhance prompt.");
      }
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.message ||
          "Unable to enhance prompt. Make sure the backend server is running."
      );
    } finally {
      setEnhancing(false);
    }
  }

  function handleAskAI() {
    if (!prompt.trim() && !image && !pdf) return;

    setError("");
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
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Describe your problem, drop an Image or PDF here, or try a starter prompt below..."
          className="w-full bg-transparent resize-none outline-none text-zinc-900 dark:text-white text-base sm:text-lg placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
        />

        {isDragging && (
          <p className="mt-2 text-sm text-cyan-500 font-medium">
            Drop your Image or PDF here to attach it...
          </p>
        )}

        <FilePreview
          file={activeFile}
          onRemove={() => {
            setImage(null);
            setPdf(null);
          }}
        />

        {error && <p className="mt-3 text-sm text-red-500">{error}</p>}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <AttachmentMenu
            onImageSelect={applyAttachment}
            onPdfSelect={applyAttachment}
            disabled={enhancing || loading}
          />

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleEnhance}
              disabled={enhancing || !prompt.trim()}
              className="px-5 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-medium disabled:opacity-50 transition-all duration-200"
            >
              {enhancing ? "✨ Enhancing..." : "✨ Enhance Prompt"}
            </button>

            <button
              type="button"
              onClick={handleAskAI}
              disabled={loading || (!prompt.trim() && !activeFile)}
              className="px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-semibold disabled:opacity-50 transition-all duration-200 shadow-lg shadow-cyan-500/20"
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
              onClick={() => setPrompt(sample)}
              className="text-xs px-3 py-1.5 rounded-full border border-zinc-200 dark:border-zinc-700 bg-zinc-100/80 dark:bg-zinc-800/70 hover:border-cyan-400 text-zinc-700 dark:text-zinc-300 transition"
            >
              {sample}
            </button>
          ))}
        </div>

        <div className="mt-6 border-t border-zinc-200 dark:border-zinc-700/80 pt-5">
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-3">
            💡 Tips • Press Ctrl+Enter to send
          </p>

          <div className="grid md:grid-cols-3 gap-3">
            <div className="rounded-xl bg-zinc-100/80 dark:bg-zinc-800/70 p-3.5 border border-zinc-200 dark:border-zinc-700">
              <p className="text-cyan-600 dark:text-cyan-400 font-semibold">
                Better Prompts
              </p>
              <p className="text-zinc-600 dark:text-zinc-400 text-sm mt-1">
                Enhance your prompt before asking AI.
              </p>
            </div>

            <div className="rounded-xl bg-zinc-100/80 dark:bg-zinc-800/70 p-3.5 border border-zinc-200 dark:border-zinc-700">
              <p className="text-emerald-600 dark:text-emerald-400 font-semibold">
                Upload Files
              </p>
              <p className="text-zinc-600 dark:text-zinc-400 text-sm mt-1">
                Drag & drop or browse PDFs and Images (up to 20 MB).
              </p>
            </div>

            <div className="rounded-xl bg-zinc-100/80 dark:bg-zinc-800/70 p-3.5 border border-zinc-200 dark:border-zinc-700">
              <p className="text-purple-600 dark:text-purple-400 font-semibold">
                Smart Answers
              </p>
              <p className="text-zinc-600 dark:text-zinc-400 text-sm mt-1">
                Short by default. Detailed when requested.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SearchBox;
