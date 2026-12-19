import { Link } from "react-router-dom";
import SearchBox from "../components/SearchBox";
import ThemeToggle from "../components/ThemeToggle";

function Home() {
  return (
    <div className="relative min-h-screen bg-zinc-50 dark:bg-[#09090B] text-zinc-900 dark:text-white overflow-hidden">
      {/* Background Glows */}
      <div className="pointer-events-none absolute top-[-150px] left-1/2 -translate-x-1/2 w-[700px] h-[700px] rounded-full bg-cyan-500/15 blur-[180px]" />
      <div className="pointer-events-none absolute bottom-[-200px] right-[-100px] w-[500px] h-[500px] rounded-full bg-purple-500/15 blur-[180px]" />

      {/* Top Bar */}
      <header className="relative z-10 max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl font-black tracking-tight">
            Ask<span className="text-cyan-400">AI</span>
          </span>
          <span className="hidden sm:inline-block text-xs px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-600 dark:text-cyan-300">
            Gemini 2.5 Flash
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/chat"
            className="text-xs sm:text-sm px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 hover:border-cyan-400 transition"
          >
            Open Chat
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="relative z-10 flex flex-col items-center justify-center min-h-[calc(100vh-80px)] px-4 sm:px-6 pb-12">
        <h1 className="text-5xl sm:text-6xl font-black tracking-tight text-center">
          <span>Ask</span>
          <span className="bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">
            AI
          </span>
        </h1>

        <p className="mt-4 text-zinc-600 dark:text-zinc-400 text-center max-w-2xl text-base sm:text-lg leading-7 sm:leading-8">
          Enhance prompts, upload PDFs &amp; Images, chat with AI and get
          structured, accurate responses.
        </p>

        <div className="w-full mt-8">
          <SearchBox />
        </div>
      </main>
    </div>
  );
}

export default Home;
