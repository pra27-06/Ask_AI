function Loader() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-[#09090B] z-50">

      <div className="flex flex-col items-center gap-6">

        <div className="relative w-20 h-20">

          <div className="absolute inset-0 rounded-full border-4 border-cyan-500 border-t-transparent animate-spin"></div>

          <div className="absolute inset-3 rounded-full border-4 border-purple-500 border-b-transparent animate-spin"></div>

        </div>

        <div className="text-center">

          <h2 className="text-2xl font-bold text-white">
            AskAI
          </h2>

          <p className="text-zinc-400 mt-2">
            Loading...
          </p>

        </div>

      </div>

    </div>
  );
}

export default Loader;