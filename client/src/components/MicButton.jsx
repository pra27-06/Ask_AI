function MicButton({
  listening,
  disabled = false,
  onClick,
  compact = false,
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={listening ? "Stop voice dictation" : "Start voice dictation"}
      title={listening ? "Click to stop listening" : "Speak your prompt"}
      className={`inline-flex items-center gap-1.5 rounded-xl font-medium transition disabled:opacity-50 ${
        compact ? "px-3 py-2 text-xs sm:text-sm" : "px-3.5 py-2 text-sm"
      } ${
        listening
          ? "bg-red-500/15 border border-red-500/50 text-red-500 animate-pulse"
          : "bg-zinc-200 hover:bg-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100"
      }`}
    >
      <span aria-hidden="true">{listening ? "🔴" : "🎙"}</span>
      <span className="hidden sm:inline">
        {listening ? "Listening..." : "Mic"}
      </span>
    </button>
  );
}

export default MicButton;
