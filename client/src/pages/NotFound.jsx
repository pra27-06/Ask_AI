import { Link } from "react-router-dom";

function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-50 dark:bg-[#09090B] text-zinc-900 dark:text-white px-6 text-center">
      <h1 className="text-7xl font-black bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">
        404
      </h1>
      <p className="mt-4 text-zinc-600 dark:text-zinc-400 text-lg">
        Page not found.
      </p>
      <Link
        to="/"
        className="mt-6 px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-black font-semibold transition"
      >
        Back to Home
      </Link>
    </div>
  );
}

export default NotFound;
