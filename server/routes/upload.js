import express from "express";
import multer from "multer";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  analyzeImage,
  analyzePdfText,
  analyzePdfInline,
  MAX_PDF_CONTEXT_CHARS,
} from "../ai/gemini.js";
import { isBlocked, funnyReply } from "../utils/safety.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const uploadRouter = express.Router();

const uploadsDir = process.env.VERCEL
  ? path.join(os.tmpdir(), "askai-uploads")
  : path.join(__dirname, "../uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const upload = multer({
  dest: uploadsDir,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20 MB
  },
  fileFilter: (req, file, cb) => {
    if (
      ALLOWED_IMAGE_TYPES.has(file.mimetype) ||
      file.mimetype === "application/pdf"
    ) {
      cb(null, true);
    } else {
      cb(
        new Error(
          "Unsupported file type. Please upload a PNG, JPG, WEBP, GIF image or a PDF document."
        )
      );
    }
  },
});

function hasValidMagicBytes(filePath, mimetype) {
  const fd = fs.openSync(filePath, "r");
  try {
    const header = Buffer.alloc(12);
    const bytesRead = fs.readSync(fd, header, 0, 12, 0);
    if (bytesRead < 4) return false;

    if (mimetype === "application/pdf") {
      return header.subarray(0, 5).toString("ascii") === "%PDF-";
    }

    if (mimetype === "image/png") {
      return (
        header[0] === 0x89 &&
        header[1] === 0x50 &&
        header[2] === 0x4e &&
        header[3] === 0x47
      );
    }

    if (mimetype === "image/jpeg" || mimetype === "image/jpg") {
      return header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
    }

    if (mimetype === "image/gif") {
      const sig = header.subarray(0, 6).toString("ascii");
      return sig === "GIF87a" || sig === "GIF89a";
    }

    if (mimetype === "image/webp") {
      return (
        bytesRead >= 12 &&
        header.subarray(0, 4).toString("ascii") === "RIFF" &&
        header.subarray(8, 12).toString("ascii") === "WEBP"
      );
    }

    return false;
  } finally {
    fs.closeSync(fd);
  }
}

function parseHistory(rawHistory) {
  if (!rawHistory) return [];
  if (Array.isArray(rawHistory)) return rawHistory;
  try {
    const parsed = JSON.parse(rawHistory);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function extractPdfContent(filePath) {
  if (typeof globalThis.DOMMatrix === "undefined") {
    globalThis.DOMMatrix = class DOMMatrix {};
  }
  const { PDFParse } = await import("pdf-parse");
  const buffer = fs.readFileSync(filePath);
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    const rawText = (result?.text || "").trim();
    const meaningfulText = rawText
      .replace(/--\s*\d+\s+of\s+\d+\s*--/g, "")
      .trim();

    return {
      text: rawText,
      hasText: meaningfulText.length > 0,
      pages: result?.total || 1,
    };
  } finally {
    await parser.destroy();
  }
}

uploadRouter.post("/", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded",
      });
    }

    if (!hasValidMagicBytes(req.file.path, req.file.mimetype)) {
      return res.status(400).json({
        success: false,
        message:
          "File content does not match the declared file type. Please upload a valid image or PDF.",
      });
    }

    const rawPrompt =
      typeof req.body.prompt === "string" ? req.body.prompt.trim() : "";
    const history = parseHistory(req.body.history);

    if (rawPrompt && isBlocked(rawPrompt)) {
      return res.json({
        success: true,
        reply: funnyReply(),
      });
    }

    if (req.file.mimetype.startsWith("image/")) {
      const prompt = rawPrompt || "Analyze this image in detail.";
      const reply = await analyzeImage(
        req.file.path,
        prompt,
        req.file.mimetype,
        history
      );

      return res.json({
        success: true,
        reply,
        fileInfo: {
          name: req.file.originalname,
          type: "image",
          mimeType: req.file.mimetype,
          size: req.file.size,
        },
      });
    }

    if (req.file.mimetype === "application/pdf") {
      const prompt =
        rawPrompt || "Summarize this PDF document and list the key points.";
      let pdfData = { text: "", hasText: false, pages: null };

      try {
        pdfData = await extractPdfContent(req.file.path);
      } catch (parseErr) {
        console.warn("pdf-parse failed, falling back to inline PDF:", parseErr.message);
      }

      if (!pdfData.hasText) {
        const reply = await analyzePdfInline(
          req.file.path,
          prompt,
          {
            filename: req.file.originalname,
            pages: pdfData.pages ?? "Unknown",
          },
          history
        );

        return res.json({
          success: true,
          reply,
          fileInfo: {
            name: req.file.originalname,
            type: "pdf",
            pages: pdfData.pages ?? "Scanned",
            size: req.file.size,
            analysisMode: "vision",
          },
          extractedText: "",
        });
      }

      const reply = await analyzePdfText(
        pdfData.text,
        prompt,
        {
          filename: req.file.originalname,
          pages: pdfData.pages,
        },
        history
      );

      return res.json({
        success: true,
        reply,
        fileInfo: {
          name: req.file.originalname,
          type: "pdf",
          pages: pdfData.pages,
          size: req.file.size,
          analysisMode: "text",
        },
        extractedText: pdfData.text.slice(0, MAX_PDF_CONTEXT_CHARS),
      });
    }

    return res.status(400).json({
      success: false,
      message: "Unsupported file type.",
    });
  } catch (err) {
    console.error("Upload Error:", err);
    return res.status(500).json({
      success: false,
      message: err.message || "Upload Failed",
    });
  } finally {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (cleanupErr) {
        console.error("Failed to remove temporary upload:", cleanupErr);
      }
    }
  }
});
