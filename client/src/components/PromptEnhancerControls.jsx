import { ENHANCE_MODES } from "../hooks/usePromptEnhancer";

function PromptEnhancerControls({
  mode,
  onModeChange,
  autoDetectedCoding = false,
  enhancing,
  canUndo,
  showCompare = false,
  onToggleCompare,
  canEnhance,
  onEnhance,
  onUndo,
  disabled = false,
  compact = false,
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative flex items-center">
        <label
          className="sr-only"
          htmlFor={compact ? "chat-enhance-mode" : "home-enhance-mode"}
        >
          Prompt enhancement style
        </label>

        <select
          id={compact ? "chat-enhance-mode" : "home-enhance-mode"}
          value={mode}
          disabled={disabled || enhancing}
          onChange={(e) => onModeChange(e.target.value)}
          title={
            autoDetectedCoding
              ? "Auto-detected Coding mode (click to change)"
              : "Enhancement style"
          }
          className={`rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/90 text-zinc-800 dark:text-zinc-200 font-medium outline-none focus:border-purple-500 disabled:opacity-50 transition ${
            compact ? "px-2.5 py-2 text-xs" : "px-3 py-2.5 text-sm"
          }`}
        >
          {ENHANCE_MODES.map((m) => (
            <option key={m.id} value={m.id}>
              {m.id === "coding" && autoDetectedCoding
                ? `Auto: ${m.label}`
                : m.label}
            </option>
          ))}
        </select>
      </div>

      <button
        type="button"
        onClick={onEnhance}
        disabled={disabled || enhancing || !canEnhance}
        className={`inline-flex items-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-medium disabled:opacity-50 transition-all duration-200 shadow-md shadow-purple-600/20 ${
          compact ? "px-3.5 py-2 text-xs sm:text-sm" : "px-4 sm:px-5 py-2.5 text-sm"
        }`}
      >
        {enhancing ? (
          <>
            <span
              className="w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin"
              aria-hidden="true"
            />
            <span>Enhancing...</span>
          </>
        ) : (
          <>
            <span aria-hidden="true">✨</span>
            <span>Enhance Prompt</span>
          </>
        )}
      </button>

      {canUndo && (
        <>
          {onToggleCompare && (
            <button
              type="button"
              onClick={onToggleCompare}
              disabled={disabled || enhancing}
              title="Compare original vs enhanced prompt"
              className={`inline-flex items-center gap-1 rounded-xl border font-medium disabled:opacity-50 transition ${
                compact ? "px-3 py-2 text-xs" : "px-3.5 py-2.5 text-sm"
              } ${
                showCompare
                  ? "border-purple-500 bg-purple-500/15 text-purple-600 dark:text-purple-300"
                  : "border-zinc-300 dark:border-zinc-600 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200"
              }`}
            >
              <span aria-hidden="true">⇄</span>
              <span>Compare</span>
            </button>
          )}

          <button
            type="button"
            onClick={onUndo}
            disabled={disabled || enhancing}
            title="Revert to your original prompt"
            className={`inline-flex items-center gap-1 rounded-xl border border-zinc-300 dark:border-zinc-600 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 font-medium disabled:opacity-50 transition ${
              compact ? "px-3 py-2 text-xs" : "px-3.5 py-2.5 text-sm"
            }`}
          >
            <span aria-hidden="true">↩</span>
            <span>Undo</span>
          </button>
        </>
      )}
    </div>
  );
}

export default PromptEnhancerControls;
