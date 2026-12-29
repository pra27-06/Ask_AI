import { Link } from "react-router-dom";
import BrandLogo from "../components/BrandLogo";

function NotFound() {
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center bg-[#f4f7fb] dark:bg-[#05070e] text-zinc-900 dark:text-white px-6 text-center overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-grid-pattern opacity-70" />
      <div className="pointer-events-none absolute w-[480px] h-[480px] rounded-full bg-cyan-500/15 blur-[150px]" />

      <div className="relative z-10 flex flex-col items-center">
        <BrandLogo size={36} />
        <h1 className="mt-6 text-7xl font-black bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">
          404
        </h1>
        <p className="mt-3 text-zinc-600 dark:text-zinc-400 text-lg">
          That page doesn&apos;t exist.
        </p>
        <Link
          to="/"
          className="mt-6 px-6 py-3 rounded-full bg-gradient-to-r from-cyan-500 to-purple-600 text-white font-semibold shadow-lg shadow-cyan-500/20 hover:opacity-95 transition"
        >
          Back to AskAI
        </Link>
      </div>
    </div>
  );
}

export default NotFound;
