function PromptCompareCard({ original, enhanced, onClose }) {
  if (!original || !enhanced) return null;

  return (
    <div className="mt-3 rounded-2xl border border-purple-500/30 bg-purple-500/5 p-3.5 text-xs sm:text-sm">
      <div className="flex items-center justify-between mb-2">
        <span className="font-semibold text-purple-600 dark:text-purple-300">
          ⇄ Before vs. Enhanced Prompt
        </span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
            aria-label="Hide comparison"
          >
            ✕
          </button>
        )}
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div className="rounded-xl bg-zinc-100/90 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-700 p-2.5">
          <p className="text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
            Original
          </p>
          <p className="text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap break-words">
            {original}
          </p>
        </div>

        <div className="rounded-xl bg-purple-500/10 border border-purple-500/30 p-2.5">
          <p className="text-[11px] uppercase tracking-wider text-purple-600 dark:text-purple-300 mb-1">
            Enhanced
          </p>
          <p className="text-zinc-900 dark:text-white whitespace-pre-wrap break-words">
            {enhanced}
          </p>
        </div>
      </div>
    </div>
  );
}

export default PromptCompareCard;
