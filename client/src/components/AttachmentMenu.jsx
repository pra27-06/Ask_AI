import { useRef } from "react";

function AttachmentMenu({ onImageSelect, onPdfSelect, disabled = false }) {
  const imageRef = useRef(null);
  const pdfRef = useRef(null);

  function handleImage(e) {
    const file = e.target.files?.[0];
    if (file) {
      onImageSelect(file);
    }
    e.target.value = "";
  }

  function handlePdf(e) {
    const file = e.target.files?.[0];
    if (file) {
      onPdfSelect(file);
    }
    e.target.value = "";
  }

  return (
    <>
      <input
        ref={imageRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        hidden
        onChange={handleImage}
      />

      <input
        ref={pdfRef}
        type="file"
        accept=".pdf,application/pdf"
        hidden
        onChange={handlePdf}
      />

      <div className="flex gap-2.5">
        <button
          type="button"
          disabled={disabled}
          onClick={() => imageRef.current?.click()}
          className="px-4 py-2 rounded-xl bg-zinc-200 hover:bg-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 disabled:opacity-50 transition text-sm font-medium"
        >
          🖼 Image
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => pdfRef.current?.click()}
          className="px-4 py-2 rounded-xl bg-zinc-200 hover:bg-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 disabled:opacity-50 transition text-sm font-medium"
        >
          📄 PDF
        </button>
      </div>
    </>
  );
}

export default AttachmentMenu;
