import BrandLogo from "./BrandLogo";

function TypingLoader() {
  return (
    <div className="flex items-start gap-3 justify-start my-6 animate-message-in">
      <div className="hidden sm:block mt-1 shrink-0">
        <BrandLogo size={28} showText={false} />
      </div>
      <div className="rounded-3xl bg-white/85 dark:bg-zinc-900/75 backdrop-blur-xl border border-zinc-200/90 dark:border-white/10 px-5 py-4 shadow-md">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce" />
          <span
            className="w-2 h-2 rounded-full bg-sky-500 animate-bounce"
            style={{ animationDelay: "0.15s" }}
          />
          <span
            className="w-2 h-2 rounded-full bg-purple-500 animate-bounce"
            style={{ animationDelay: "0.3s" }}
          />
          <span className="ml-2 text-zinc-600 dark:text-zinc-400 text-sm">
            AskAI is thinking...
          </span>
        </div>
      </div>
    </div>
  );
}

export default TypingLoader;
