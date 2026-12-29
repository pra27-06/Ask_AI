import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import BrandLogo from "../components/BrandLogo";
import ThemeToggle from "../components/ThemeToggle";
import { saveUserProfile } from "../utils/auth";

function Login() {
  const navigate = useNavigate();

  const [mode, setMode] = useState("signin"); // "signin" | "signup"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 4) {
      setError("Password must be at least 4 characters.");
      return;
    }
    if (mode === "signup" && !name.trim()) {
      setError("Please enter your name.");
      return;
    }

    setError("");
    saveUserProfile({
      name: mode === "signup" ? name : email.split("@")[0],
      email,
    });
    navigate("/chat");
  }

  return (
    <div className="relative min-h-screen bg-[#f4f7fb] dark:bg-[#05070e] text-zinc-900 dark:text-white overflow-hidden flex flex-col">
      {/* Ambient Background */}
      <div className="pointer-events-none absolute inset-0 bg-grid-pattern opacity-80" />
      <div className="pointer-events-none absolute -top-40 -left-24 w-[520px] h-[520px] rounded-full bg-cyan-500/20 blur-[150px] animate-float-slow" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 w-[560px] h-[560px] rounded-full bg-purple-600/20 blur-[160px] animate-float-slow" />

      {/* Top Nav */}
      <header className="relative z-10 max-w-6xl w-full mx-auto px-5 sm:px-8 py-5 flex items-center justify-between">
        <Link to="/" className="hover:opacity-90 transition">
          <BrandLogo size={32} />
        </Link>

        <div className="flex items-center gap-3">
          <Link
            to="/chat"
            className="text-xs sm:text-sm font-medium px-4 py-2 rounded-full border border-zinc-300/80 dark:border-zinc-700/80 bg-white/70 dark:bg-zinc-900/60 backdrop-blur-md hover:border-cyan-400 transition"
          >
            Skip to Chat →
          </Link>
          <ThemeToggle />
        </div>
      </header>

      {/* Main Split Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-8 py-8">
        <div className="w-full max-w-5xl grid lg:grid-cols-2 gap-8 items-center">
          {/* Left Visual Showcase */}
          <div className="hidden lg:flex flex-col space-y-6 pr-4">
            <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 text-cyan-600 dark:text-cyan-300 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Zero-obstacle workspace • Login optional
            </div>

            <h1 className="text-4xl xl:text-5xl font-black tracking-tight leading-[1.12]">
              Think rough.{" "}
              <span className="bg-gradient-to-r from-cyan-400 via-sky-400 to-purple-500 bg-clip-text text-transparent">
                Ask sharp.
              </span>
            </h1>

            <p className="text-zinc-600 dark:text-zinc-400 text-base leading-7 max-w-md">
              Personalize your AskAI workspace with a quick profile, or jump
              straight into streaming AI chat, voice commands, and multimodal
              PDF/image analysis as a guest.
            </p>

            {/* Glass Preview Card */}
            <div className="rounded-3xl border border-zinc-200/80 dark:border-white/10 bg-white/75 dark:bg-zinc-900/65 backdrop-blur-2xl p-5 shadow-2xl space-y-3">
              <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                <span className="font-semibold text-purple-600 dark:text-purple-300">
                  ✨ Smart Prompt Enhancer
                </span>
                <span className="px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-600 dark:text-purple-300">
                  Balanced Mode
                </span>
              </div>

              <div className="rounded-2xl bg-zinc-100/80 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800 p-3 text-xs">
                <span className="text-zinc-400 uppercase tracking-wider text-[10px]">
                  Before
                </span>
                <p className="mt-1 text-zinc-700 dark:text-zinc-300 font-medium">
                  &ldquo;fruits&rdquo;
                </p>
              </div>

              <div className="rounded-2xl bg-gradient-to-br from-cyan-500/10 to-purple-500/10 border border-cyan-500/30 p-3 text-xs">
                <span className="text-cyan-600 dark:text-cyan-300 uppercase tracking-wider text-[10px] font-semibold">
                  Enhanced Prompt
                </span>
                <p className="mt-1 text-zinc-800 dark:text-zinc-100 leading-relaxed">
                  &ldquo;Give me a clear overview of the top everyday fruits,
                  their key vitamins and health benefits, and practical ways to
                  include them in a balanced daily diet.&rdquo;
                </p>
              </div>
            </div>
          </div>

          {/* Right Frosted Auth Card */}
          <div className="w-full max-w-md mx-auto">
            <div className="rounded-[30px] border border-zinc-200/90 dark:border-white/10 bg-white/85 dark:bg-zinc-900/75 backdrop-blur-2xl shadow-2xl p-6 sm:p-8 ring-1 ring-black/5 dark:ring-white/5">
              {/* Instant Guest Bypass Banner */}
              <button
                type="button"
                onClick={() => navigate("/chat")}
                className="w-full mb-6 flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-gradient-to-r from-cyan-500/15 via-sky-500/15 to-purple-500/15 hover:from-cyan-500/25 hover:to-purple-500/25 border border-cyan-500/30 text-left transition group"
              >
                <div>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                    Continue without signing in
                  </p>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    Instant guest access — no account needed
                  </p>
                </div>
                <span className="text-cyan-500 font-bold group-hover:translate-x-0.5 transition-transform">
                  →
                </span>
              </button>

              <div className="flex items-center gap-3 mb-6">
                <div className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
                <span className="text-[11px] uppercase tracking-widest text-zinc-400">
                  or personalize workspace
                </span>
                <div className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
              </div>

              {/* Segmented Toggle */}
              <div className="grid grid-cols-2 p-1 rounded-2xl bg-zinc-100 dark:bg-zinc-950/80 border border-zinc-200 dark:border-zinc-800 mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setError("");
                  }}
                  className={`py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
                    mode === "signin"
                      ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-sm"
                      : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setError("");
                  }}
                  className={`py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
                    mode === "signup"
                      ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-sm"
                      : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                  }`}
                >
                  Create Account
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === "signup" && (
                  <div>
                    <label
                      htmlFor="login-name"
                      className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1.5"
                    >
                      Display Name
                    </label>
                    <input
                      id="login-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Prachi"
                      className="w-full px-4 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950/80 border border-zinc-300 dark:border-zinc-800 focus:border-cyan-400 outline-none text-sm text-zinc-900 dark:text-white transition"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1.5"
                  >
                    Email Address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-4 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950/80 border border-zinc-300 dark:border-zinc-800 focus:border-cyan-400 outline-none text-sm text-zinc-900 dark:text-white transition"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-4 py-2.5 pr-16 rounded-xl bg-zinc-50 dark:bg-zinc-950/80 border border-zinc-300 dark:border-zinc-800 focus:border-cyan-400 outline-none text-sm text-zinc-900 dark:text-white transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                {error && (
                  <p className="text-xs text-red-500 font-medium">{error}</p>
                )}

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500 via-sky-500 to-purple-600 hover:opacity-95 text-white font-semibold text-sm shadow-lg shadow-cyan-500/25 transition"
                >
                  {mode === "signin"
                    ? "Sign In & Open AskAI"
                    : "Create Local Profile"}
                </button>
              </form>

              <p className="mt-5 text-center text-[11px] text-zinc-500 dark:text-zinc-400">
                Profiles are saved locally in your browser — zero barriers to
                explore AskAI.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Login;
