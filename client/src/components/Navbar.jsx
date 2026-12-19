import ThemeToggle from "./ThemeToggle";

function Navbar() {
  return (
    <nav className="flex justify-between items-center px-8 py-5 border-b border-zinc-800 backdrop-blur-xl">

      <h1 className="text-3xl font-bold text-cyan-400">
        AskAI
      </h1>

      <div className="flex items-center gap-4">

        <button className="px-5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 transition">
          Login
        </button>

        <button className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-600 transition">
          Sign Up
        </button>

        <ThemeToggle />

      </div>

    </nav>
  );
}

export default Navbar;