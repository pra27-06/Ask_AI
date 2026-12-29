import { useState } from "react";
import { Link } from "react-router-dom";
import BrandLogo from "../components/BrandLogo";
import SearchBox from "../components/SearchBox";
import ThemeToggle from "../components/ThemeToggle";
import { clearUserProfile, loadUserProfile } from "../utils/auth";

const HIGHLIGHTS = [
  {
    title: "Smart Prompt Enhancer",
    desc: "Rewrites rough ideas into sharp prompts with 4 modes, Compare & Undo.",
    accent: "from-purple-500/20 to-fuchsia-500/10 border-purple-500/25",
    iconColor: "text-purple-400",
    iconPath: "M12 2L14.4 8.6L21 11L14.4 13.4L12 20L9.6 13.4L3 11L9.6 8.6L12 2Z",
  },
  {
    title: "Voice, Images & PDFs",
    desc: "Dictate with Mic or drop PNG, JPG, WEBP & text/scanned PDFs up to 20 MB.",
    accent: "from-emerald-500/20 to-teal-500/10 border-emerald-500/25",
    iconColor: "text-emerald-400",
    iconPath: "M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Zm7 8v2a7 7 0 0 1-14 0v-2",
  },
  {
    title: "Real-Time Streaming",
    desc: "Watch Gemini 2.5 Flash stream Markdown & code live with persistent history.",
    accent: "from-cyan-500/20 to-sky-500/10 border-cyan-500/25",
    iconColor: "text-cyan-400",
    iconPath: "M13 2L3 14h9l-1 8 10-12h-9l1-8z",
  },
];

function Home() {
  const [user, setUser] = useState(() => loadUserProfile());

  function handleSignOut() {
    clearUserProfile();
    setUser(null);
  }

  return (
    <div className="relative min-h-screen bg-[#f4f7fb] dark:bg-[#05070e] text-zinc-900 dark:text-white overflow-hidden flex flex-col">
      {/* Atmospheric Grid & Glows */}
      <div className="pointer-events-none absolute inset-0 bg-grid-pattern opacity-80" />
      <div className="pointer-events-none absolute -top-44 left-1/2 -translate-x-1/2 w-[760px] h-[520px] rounded-full bg-cyan-500/18 blur-[160px] animate-float-slow" />
      <div className="pointer-events-none absolute bottom-[-180px] right-[-120px] w-[540px] h-[540px] rounded-full bg-purple-600/18 blur-[170px] animate-float-slow" />

      {/* Top Navigation */}
      <header className="relative z-10 max-w-6xl w-full mx-auto px-5 sm:px-8 py-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/" className="hover:opacity-90 transition">
            <BrandLogo size={32} />
          </Link>
          <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full bg-white/75 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 backdrop-blur-md">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Gemini 2.5 Flash
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/chat"
            className="text-xs sm:text-sm font-medium px-4 py-2 rounded-full border border-zinc-300/80 dark:border-zinc-700/80 bg-white/75 dark:bg-zinc-900/60 hover:border-cyan-400 backdrop-blur-md transition"
          >
            Open Chat
          </Link>

          {user ? (
            <div className="inline-flex items-center gap-2 pl-2 pr-3 py-1 rounded-full border border-zinc-300/80 dark:border-zinc-700/80 bg-white/80 dark:bg-zinc-900/70 backdrop-blur-md">
              <span className="w-6 h-6 rounded-full bg-gradient-to-br from-cyan-400 to-purple-500 text-white text-xs font-bold flex items-center justify-center">
                {user.name[0]?.toUpperCase() || "A"}
              </span>
              <span className="hidden sm:inline text-xs font-medium">
                {user.name}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                className="text-[11px] text-zinc-400 hover:text-red-400 ml-0.5"
                title="Sign out"
              >
                ✕
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="text-xs sm:text-sm font-semibold px-4 py-2 rounded-full bg-gradient-to-r from-cyan-500 to-purple-600 hover:opacity-95 text-white shadow-md shadow-cyan-500/20 transition"
            >
              Sign In
            </Link>
          )}

          <ThemeToggle />
        </div>
      </header>

      {/* Main Hero */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 sm:px-6 pb-12 pt-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-purple-500/30 bg-purple-500/10 text-purple-600 dark:text-purple-300 text-xs font-medium mb-5 backdrop-blur-md">
          <span>✨</span>
          <span>No login required • Prompt Enhancer + Streaming Chat</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-center max-w-3xl leading-[1.08]">
          Think rough.{" "}
          <span className="bg-gradient-to-r from-cyan-400 via-sky-400 to-purple-500 bg-clip-text text-transparent">
            Ask sharp.
          </span>
        </h1>

        <p className="mt-4 text-zinc-600 dark:text-zinc-400 text-center max-w-2xl text-base sm:text-lg leading-7">
          Turn vague ideas into high-clarity prompts, dictate with your voice,
          and analyze images or PDFs with live streaming responses.
        </p>

        <div className="w-full mt-6">
          <SearchBox />
        </div>

        {/* Compact Feature Bento */}
        <div className="w-full max-w-4xl px-4 sm:px-6 mt-6 grid md:grid-cols-3 gap-3.5">
          {HIGHLIGHTS.map((item) => (
            <div
              key={item.title}
              className={`rounded-2xl border bg-gradient-to-br ${item.accent} bg-white/60 dark:bg-zinc-900/50 backdrop-blur-xl p-4 shadow-sm hover:-translate-y-0.5 transition-transform`}
            >
              <div className={`mb-2 ${item.iconColor}`}>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={item.iconPath} />
                </svg>
              </div>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
                {item.title}
              </h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export default Home;
