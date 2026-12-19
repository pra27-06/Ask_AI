export const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export function isImageFile(file) {
  return Boolean(file && ALLOWED_IMAGE_TYPES.has(file.type));
}

export function isPdfFile(file) {
  return Boolean(file && file.type === "application/pdf");
}

export function validateAttachment(file) {
  if (!file) {
    return { valid: false, error: "No file selected." };
  }

  if (!isImageFile(file) && !isPdfFile(file)) {
    return {
      valid: false,
      error:
        "Unsupported file type. Please upload a PNG, JPG, WEBP, GIF image or a PDF document.",
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `${file.name} exceeds the 20 MB upload limit.`,
    };
  }

  return {
    valid: true,
    kind: isPdfFile(file) ? "pdf" : "image",
  };
}

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
