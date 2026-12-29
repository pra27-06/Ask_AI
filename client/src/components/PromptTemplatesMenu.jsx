import { useState } from "react";
import {
  createTemplateFromPrompt,
  loadPromptTemplates,
  savePromptTemplates,
} from "../utils/promptTemplates";

function PromptTemplatesMenu({
  currentPrompt,
  onSelectTemplate,
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [templates, setTemplates] = useState(() => loadPromptTemplates());
  const [newTitle, setNewTitle] = useState("");

  function handleSaveCurrent() {
    if (!currentPrompt?.trim()) return;
    const created = createTemplateFromPrompt(newTitle, currentPrompt);
    const next = [created, ...templates];
    setTemplates(next);
    savePromptTemplates(next);
    setNewTitle("");
  }

  function handleDelete(id) {
    const next = templates.filter((t) => t.id !== id);
    setTemplates(next);
    savePromptTemplates(next);
  }

  return (
    <div className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-200 hover:bg-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 disabled:opacity-50 transition text-xs sm:text-sm font-medium"
      >
        <span aria-hidden="true">📚</span>
        <span>Templates</span>
      </button>

      {open && (
        <div className="absolute left-0 bottom-full mb-2 z-50 w-72 sm:w-80 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-2xl p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Prompt Library
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
              aria-label="Close templates"
            >
              ✕
            </button>
          </div>

          {currentPrompt?.trim() && (
            <div className="mb-3 p-2 rounded-xl bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 space-y-2">
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Template name (optional)..."
                className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 outline-none text-zinc-900 dark:text-white"
              />
              <button
                type="button"
                onClick={handleSaveCurrent}
                className="w-full px-2.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium transition"
              >
                ☆ Save Current Prompt
              </button>
            </div>
          )}

          <div className="max-h-52 overflow-y-auto space-y-1.5">
            {templates.map((tpl) => (
              <div
                key={tpl.id}
                className="group flex items-start justify-between gap-2 rounded-xl p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectTemplate(tpl.prompt);
                    setOpen(false);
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
                    onClick={() => handleDelete(tpl.id)}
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
      )}
    </div>
  );
}

export default PromptTemplatesMenu;
