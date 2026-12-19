const fs = require("fs");
const path = require("path");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const MODEL_NAME = "gemini-2.5-flash";
const MAX_HISTORY_MESSAGES = 20;
const MAX_PDF_CONTEXT_CHARS = 40000;

function getModel() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey === "YOUR_GEMINI_API_KEY") {
    throw new Error(
      "GEMINI_API_KEY is missing or not configured in server/.env."
    );
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({ model: MODEL_NAME });
}

function formatHistory(history = []) {
  if (!Array.isArray(history) || history.length === 0) return "";

  return history
    .slice(-MAX_HISTORY_MESSAGES)
    .filter((msg) => msg && typeof msg.message === "string" && msg.message.trim())
    .map((msg) => {
      const role = msg.sender === "user" ? "User" : "Assistant";
      return `${role}: ${msg.message.trim()}`;
    })
    .join("\n");
}

function buildChatPrompt({ prompt, history = [], documentContext = null }) {
  const formattedHistory = formatHistory(history);

  let finalPrompt = `You are AskAI.

Follow these rules carefully:
- Give accurate, well-structured answers.
- Keep answers concise by default.
- Use Markdown headings and bullet points where helpful.
- Don't write long essays unless the user asks.
- If the user asks "Explain in detail", explain deeply.
- Continue the conversation naturally using the conversation history.
`;

  if (documentContext && typeof documentContext.text === "string" && documentContext.text.trim()) {
    const docText = documentContext.text.slice(0, MAX_PDF_CONTEXT_CHARS);
    finalPrompt += `
Active PDF Document Context (${documentContext.filename || "uploaded.pdf"}, ${documentContext.pages || "?"} pages):
"""
${docText}
"""
`;
  }

  if (formattedHistory) {
    finalPrompt += `
Conversation History:
${formattedHistory}
`;
  }

  finalPrompt += `
Current User Message:
${prompt}
`;

  return finalPrompt;
}

// -------------------------
// Normal Chat / Text
// -------------------------

async function askGemini(prompt) {
  const model = getModel();
  const result = await model.generateContent(prompt);
  const text = result?.response?.text?.();

  if (!text) {
    throw new Error("Empty response received from Gemini.");
  }

  return text;
}

// -------------------------
// Image Analysis
// -------------------------

function resolveImageMimeType(filePath, providedMimeType) {
  const supported = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
  ]);

  if (providedMimeType === "image/jpg") {
    return "image/jpeg";
  }

  if (providedMimeType && supported.has(providedMimeType)) {
    return providedMimeType;
  }

  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  return "image/jpeg";
}

async function analyzeImage(filePath, prompt, providedMimeType, history = []) {
  const model = getModel();
  const imageBuffer = fs.readFileSync(filePath);
  const mimeType = resolveImageMimeType(filePath, providedMimeType);
  const formattedHistory = formatHistory(history);

  const instruction = formattedHistory
    ? `You are AskAI. Use the conversation history if relevant and answer the user's question about the attached image clearly using Markdown.\n\nConversation History:\n${formattedHistory}\n\nUser Question:\n${prompt}`
    : `You are AskAI. Analyze the attached image and answer the user's question clearly using Markdown.\n\nUser Question:\n${prompt}`;

  const result = await model.generateContent([
    {
      inlineData: {
        data: imageBuffer.toString("base64"),
        mimeType,
      },
    },
    instruction,
  ]);

  const text = result?.response?.text?.();
  if (!text) {
    throw new Error("Empty image analysis response received from Gemini.");
  }

  return text;
}

// -------------------------
// PDF Analysis
// -------------------------

async function analyzePdfText(
  extractedText,
  prompt,
  metadata = {},
  history = []
) {
  const isTruncated = extractedText.length > MAX_PDF_CONTEXT_CHARS;
  const content = isTruncated
    ? `${extractedText.slice(0, MAX_PDF_CONTEXT_CHARS)}\n\n[Note: Document truncated at ${MAX_PDF_CONTEXT_CHARS} characters.]`
    : extractedText;

  const formattedHistory = formatHistory(history);

  let pdfPrompt = `You are AskAI, an expert document analyst.

Analyze the uploaded PDF content below and answer the user's request clearly using Markdown headings and bullet points.
If the answer cannot be found in the PDF content, clearly state what is missing.

Document Name: ${metadata.filename || "document.pdf"}
Total Pages: ${metadata.pages ?? "Unknown"}

PDF Content:
"""
${content}
"""
`;

  if (formattedHistory) {
    pdfPrompt += `
Conversation History:
${formattedHistory}
`;
  }

  pdfPrompt += `
User Request:
${prompt}
`;

  return askGemini(pdfPrompt);
}

module.exports = {
  askGemini,
  analyzeImage,
  analyzePdfText,
  buildChatPrompt,
  MAX_PDF_CONTEXT_CHARS,
};
