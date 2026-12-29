function PromptEnhancerControls({
  mode,
  enhancing,
  canUndo,
  showCompare = false,
  onToggleCompare,
  canEnhance,
  onEnhance,
  onUndo,
  disabled = false,
}) {
  return (
    <div className="flex items-center gap-1.5">
      {canUndo && (
        <>
          {onToggleCompare && (
            <button
              type="button"
              onClick={onToggleCompare}
              disabled={disabled || enhancing}
              title="Compare original vs enhanced prompt"
              aria-label="Compare original vs enhanced prompt"
              className={`h-9 px-2.5 rounded-full border text-xs font-medium transition disabled:opacity-40 ${
                showCompare
                  ? "border-purple-500 bg-purple-500/15 text-purple-600 dark:text-purple-300"
                  : "border-zinc-300 dark:border-zinc-700 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200"
              }`}
            >
              ⇄
            </button>
          )}

          <button
            type="button"
            onClick={onUndo}
            disabled={disabled || enhancing}
            title="Undo prompt enhancement"
            aria-label="Undo prompt enhancement"
            className="h-9 px-2.5 rounded-full border border-zinc-300 dark:border-zinc-700 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 text-xs font-medium transition disabled:opacity-40"
          >
            ↩
          </button>
        </>
      )}

      <button
        type="button"
        onClick={onEnhance}
        disabled={disabled || enhancing || !canEnhance}
        aria-label={`Enhance prompt (${mode} mode)`}
        title={`Enhance prompt (${mode} mode)`}
        className="w-9 h-9 rounded-full flex items-center justify-center bg-purple-600 hover:bg-purple-500 text-white disabled:opacity-40 transition shadow-md shadow-purple-600/20"
      >
        {enhancing ? (
          <span
            className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin"
            aria-hidden="true"
          />
        ) : (
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 2L14.4 8.6L21 11L14.4 13.4L12 20L9.6 13.4L3 11L9.6 8.6L12 2Z" />
            <path d="M19 3L19.8 5.2L22 6L19.8 6.8L19 9L18.2 6.8L16 6L18.2 5.2L19 3Z" />
          </svg>
        )}
      </button>
    </div>
  );
}

export default PromptEnhancerControls;
