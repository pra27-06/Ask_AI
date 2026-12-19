function TypingLoader() {
  return (
    <div className="flex justify-start my-6 animate-message-in">
      <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 px-5 py-4 shadow-md">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-cyan-500 animate-bounce" />
          <span
            className="w-2 h-2 rounded-full bg-cyan-500 animate-bounce"
            style={{ animationDelay: "0.15s" }}
          />
          <span
            className="w-2 h-2 rounded-full bg-purple-500 animate-bounce"
            style={{ animationDelay: "0.3s" }}
          />
          <span className="ml-3 text-zinc-600 dark:text-zinc-400 text-sm">
            AskAI is thinking...
          </span>
        </div>
      </div>
    </div>
  );
}

export default TypingLoader;
