import { useEffect, useRef, useState } from "react";
import { ENHANCE_MODES } from "../hooks/usePromptEnhancer";
import {
  createTemplateFromPrompt,
  loadPromptTemplates,
  savePromptTemplates,
} from "../utils/promptTemplates";

function ComposerMenu({
  onImageSelect,
  onPdfSelect,
  currentPrompt,
  onSelectTemplate,
  enhanceMode,
  onEnhanceModeChange,
  autoDetectedCoding = false,
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [templates, setTemplates] = useState(() => loadPromptTemplates());
  const [newTitle, setNewTitle] = useState("");

  const menuRef = useRef(null);
  const imageRef = useRef(null);
  const pdfRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
        setShowTemplates(false);
      }
    }

    function handleEscape(e) {
      if (e.key === "Escape") {
        setOpen(false);
        setShowTemplates(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  function handleImage(e) {
    const file = e.target.files?.[0];
    if (file) onImageSelect(file);
    e.target.value = "";
  }

  function handlePdf(e) {
    const file = e.target.files?.[0];
    if (file) onPdfSelect(file);
    e.target.value = "";
  }

  function handleSaveCurrent() {
    if (!currentPrompt?.trim()) return;
    const created = createTemplateFromPrompt(newTitle, currentPrompt);
    const next = [created, ...templates];
    setTemplates(next);
    savePromptTemplates(next);
    setNewTitle("");
  }

  function handleDeleteTemplate(id) {
    const next = templates.filter((t) => t.id !== id);
    setTemplates(next);
    savePromptTemplates(next);
  }

  return (
    <div ref={menuRef} className="relative">
      <input
        ref={imageRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        hidden
        onChange={handleImage}
      />
      <input
        ref={pdfRef}
        type="file"
        accept=".pdf,application/pdf"
        hidden
        onChange={handlePdf}
      />

      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Open attachments and prompt tools"
        title="Add Image, PDF, Templates, or Enhance Style"
        aria-expanded={open}
        className={`w-9 h-9 rounded-full flex items-center justify-center border transition disabled:opacity-50 ${
          open
            ? "bg-cyan-500 text-black border-cyan-400 rotate-45"
            : "bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200"
        }`}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>

      {open && (
        <div className="absolute left-0 bottom-full mb-2.5 z-50 w-72 sm:w-80 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-2xl p-2.5">
          {showTemplates ? (
            <div>
              <div className="flex items-center justify-between px-1.5 pb-2 mb-2 border-b border-zinc-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowTemplates(false)}
                  className="text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-cyan-500 flex items-center gap-1"
                >
                  <span>←</span>
                  <span>Prompt Templates</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setShowTemplates(false);
                  }}
                  className="text-xs text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                  aria-label="Close menu"
                >
                  ✕
                </button>
              </div>

              {currentPrompt?.trim() && (
                <div className="mb-2.5 p-2 rounded-xl bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 space-y-1.5">
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Save current as template..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 outline-none text-zinc-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={handleSaveCurrent}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium transition"
                  >
                    ☆ Save Prompt
                  </button>
                </div>
              )}

              <div className="max-h-52 overflow-y-auto space-y-1">
                {templates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="group flex items-start justify-between gap-2 rounded-xl p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectTemplate?.(tpl.prompt);
                        setOpen(false);
                        setShowTemplates(false);
                      }}
                      className="flex-1 min-w-0 text-left"
                    >
                      <p className="text-xs font-semibold text-zinc-900 dark:text-white truncate">
                        {tpl.name}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-2 mt-0.5">
                        {tpl.prompt}
                      </p>
                    </button>

                    {!tpl.builtIn && (
                      <button
                        type="button"
                        onClick={() => handleDeleteTemplate(tpl.id)}
                        title="Delete template"
                        className="text-xs text-zinc-400 hover:text-red-500 px-1"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  imageRef.current?.click();
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm text-zinc-800 dark:text-zinc-100 transition text-left"
              >
                <span className="text-base" aria-hidden="true">
                  🖼
                </span>
                <span>Upload Image</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  pdfRef.current?.click();
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm text-zinc-800 dark:text-zinc-100 transition text-left"
              >
                <span className="text-base" aria-hidden="true">
                  📄
                </span>
                <span>Upload PDF</span>
              </button>

              <button
                type="button"
                onClick={() => setShowTemplates(true)}
                className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm text-zinc-800 dark:text-zinc-100 transition text-left"
              >
                <span className="flex items-center gap-3">
                  <span className="text-base" aria-hidden="true">
                    📚
                  </span>
                  <span>Prompt Templates</span>
                </span>
                <span className="text-xs text-zinc-400">→</span>
              </button>

              <div className="pt-2 mt-1 border-t border-zinc-200 dark:border-zinc-800 px-2 pb-1">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Enhance Style
                  </span>
                  {autoDetectedCoding && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-500 dark:text-purple-300 font-medium">
                      Auto: Coding
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {ENHANCE_MODES.map((m) => {
                    const active = enhanceMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onEnhanceModeChange?.(m.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
                          active
                            ? "bg-purple-600 text-white"
                            : "bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300"
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default ComposerMenu;
