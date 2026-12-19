import { useEffect, useMemo } from "react";
import { formatFileSize, isPdfFile } from "../utils/files";

function FilePreview({ file, onRemove }) {
  const isPdf = isPdfFile(file);

  const previewUrl = useMemo(() => {
    if (!file || isPdf) return null;
    return URL.createObjectURL(file);
  }, [file, isPdf]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  if (!file) return null;

  return (
    <div
      className={`mt-3 inline-flex items-center gap-3 rounded-2xl px-3.5 py-2 text-sm border ${
        isPdf
          ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
          : "bg-cyan-500/10 border-cyan-500/30 text-cyan-700 dark:text-cyan-300"
      }`}
    >
      {previewUrl ? (
        <img
          src={previewUrl}
          alt={file.name}
          className="w-10 h-10 rounded-lg object-cover border border-cyan-500/30 shrink-0"
        />
      ) : (
        <span className="text-xl leading-none">{isPdf ? "📄" : "🖼"}</span>
      )}

      <div className="flex flex-col min-w-0">
        <span className="font-medium truncate max-w-[220px] sm:max-w-[320px]">
          {file.name}
        </span>
        <span className="text-xs opacity-75">{formatFileSize(file.size)}</span>
      </div>

      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="ml-1 p-1 rounded-lg text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white hover:bg-black/10 dark:hover:bg-white/10 transition"
          aria-label={`Remove ${file.name}`}
          title="Remove attachment"
        >
          ✕
        </button>
      )}
    </div>
  );
}

export default FilePreview;
