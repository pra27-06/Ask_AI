function BrandLogo({ size = 28, showText = true }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        style={{ width: size, height: size }}
        className="rounded-xl bg-gradient-to-br from-cyan-400 via-sky-500 to-purple-600 flex items-center justify-center shadow-lg shadow-cyan-500/25 ring-1 ring-white/20 shrink-0"
      >
        <svg
          width={Math.round(size * 0.56)}
          height={Math.round(size * 0.56)}
          viewBox="0 0 24 24"
          fill="white"
          aria-hidden="true"
        >
          <path d="M12 2L14.6 9.4L22 12L14.6 14.6L12 22L9.4 14.6L2 12L9.4 9.4L12 2Z" />
        </svg>
      </span>
      {showText && (
        <span className="text-xl font-black tracking-tight text-zinc-900 dark:text-white">
          Ask
          <span className="bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
            AI
          </span>
        </span>
      )}
    </span>
  );
}

export default BrandLogo;
