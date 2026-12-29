const fs = require("fs");
const path = require("path");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const MODEL_NAME = "gemini-2.5-flash";
const MAX_HISTORY_MESSAGES = 20;
const MAX_PDF_CONTEXT_CHARS = 40000;

const ENHANCE_MODE_INSTRUCTIONS = {
  balanced: {
    label: "Balanced",
    guidance:
      "Rewrite into 1–3 natural, clear sentences that directly ask for what the user wants, adding helpful specifics (key points to cover and a clean format) so the AI gives a great everyday answer.",
  },
  detailed: {
    label: "Detailed",
    guidance:
      "Rewrite into a thorough, natural prompt (2–4 sentences) that asks for a well-structured deep dive with key categories, practical examples, trade-offs, and clear headings.",
  },
  concise: {
    label: "Concise",
    guidance:
      "Rewrite into 1 crisp, direct sentence asking for a short, scannable answer (such as key bullet points) with no fluff.",
  },
  coding: {
    label: "Coding",
    guidance:
      "Rewrite into a natural, direct developer prompt (1–3 sentences) asking for clean, production-ready code, edge-case handling, and a brief explanation with an example.",
  },
};

const PERSONA_PRESETS = {
  general: {
    label: "General Assistant",
    instruction:
      "You are AskAI, a clear, accurate, and helpful AI assistant.",
  },
  engineer: {
    label: "Senior Engineer",
    instruction:
      "You are AskAI acting as a Senior Software Engineer. Prioritize clean architecture, edge cases, security, performance, and production-grade code.",
  },
  tutor: {
    label: "Patient Tutor",
    instruction:
      "You are AskAI acting as a patient, encouraging Tutor. Break down concepts step by step with intuitive analogies and small, easy-to-follow examples.",
  },
  career: {
    label: "Career & Resume Coach",
    instruction:
      "You are AskAI acting as an expert Career & Resume Coach. Give actionable, recruiter-focused feedback using strong action verbs and measurable impact framing.",
  },
};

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

function normalizeEnhanceMode(mode) {
  if (typeof mode !== "string") return "balanced";
  const key = mode.trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(ENHANCE_MODE_INSTRUCTIONS, key)
    ? key
    : "balanced";
}

function normalizePersona(persona) {
  if (typeof persona !== "string") return "general";
  const key = persona.trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(PERSONA_PRESETS, key)
    ? key
    : "general";
}

function buildEnhancePrompt(userPrompt, mode = "balanced") {
  const normalizedMode = normalizeEnhanceMode(mode);
  const { label, guidance } = ENHANCE_MODE_INSTRUCTIONS[normalizedMode];

  return `You rewrite a user's rough idea into a natural, direct prompt that a person would actually type into ChatGPT to get a great answer.

Mode (${label}):
${guidance}

Strict Style Rules:
- Write in plain, natural language (like a smart human asking an AI directly).
- NEVER use template section labels or headings like "Role:", "Context:", "Task:", "Objective:", "Output Format:", "Constraints:", or "Persona:".
- NEVER leave fill-in-the-blank brackets like "[insert topic]" or "[target audience]". If the user's input is short (e.g., a single word like "fruits"), naturally infer the most useful practical request.
- Do NOT answer the prompt itself, and do NOT add any intro like "Here is your enhanced prompt:".
- Return ONLY the ready-to-send prompt text.

Example:
Rough input: "fruits"
Good Balanced output:
"Give me a clear overview of the top everyday fruits, their key vitamins and health benefits, and practical ways to include them in a balanced daily diet. Include a quick comparison table."

Rough input: "write debounce function in js"
Good Coding output:
"Write a clean, reusable JavaScript debounce function that handles edge cases like leading/trailing execution and cancellation, and include a short usage example with a brief explanation."

Now rewrite this user input:
${userPrompt}`;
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

function buildChatPrompt({
  prompt,
  history = [],
  documentContext = null,
  persona = "general",
}) {
  const formattedHistory = formatHistory(history);
  const normalizedPersona = normalizePersona(persona);
  const personaInstruction = PERSONA_PRESETS[normalizedPersona].instruction;

  let finalPrompt = `${personaInstruction}

Follow these rules carefully:
- Give accurate, well-structured answers.
- Keep answers concise by default.
- Use Markdown headings, bullet points, and fenced code blocks with language tags where helpful.
- Don't write long essays unless the user asks.
- If the user asks "Explain in detail", explain deeply.
- Continue the conversation naturally using the conversation history.
`;

  if (
    documentContext &&
    typeof documentContext.text === "string" &&
    documentContext.text.trim()
  ) {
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

function isTransientGeminiError(err) {
  const status = err?.status;
  const msg = String(err?.message || "");
  return status === 503 || msg.includes("[503 ") || msg.includes("Service Unavailable");
}

async function withGeminiRetry(fn, { signal, retries = 2, delayMs = 700 } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (signal?.aborted) throw lastErr || new Error("Aborted");
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt < retries && isTransientGeminiError(err) && !signal?.aborted) {
        await new Promise((resolve) => setTimeout(resolve, delayMs * (attempt + 1)));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

// -------------------------
// Normal Chat / Text
// -------------------------

async function askGemini(prompt) {
  const model = getModel();
  const result = await withGeminiRetry(() => model.generateContent(prompt));
  const text = result?.response?.text?.();

  if (!text) {
    throw new Error("Empty response received from Gemini.");
  }

  return text;
}

// -------------------------
// Streaming Chat
// -------------------------

async function streamGemini(prompt, { onChunk, signal } = {}) {
  const model = getModel();
  const result = await withGeminiRetry(
    () => model.generateContentStream(prompt),
    { signal }
  );
  let fullText = "";

  for await (const chunk of result.stream) {
    if (signal?.aborted) {
      break;
    }

    const token = chunk?.text?.() || "";
    if (token) {
      fullText += token;
      if (typeof onChunk === "function") {
        onChunk(token);
      }
    }
  }

  if (!signal?.aborted && !fullText) {
    throw new Error("Empty streaming response received from Gemini.");
  }

  return fullText;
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

  const result = await withGeminiRetry(() =>
    model.generateContent([
      {
        inlineData: {
          data: imageBuffer.toString("base64"),
          mimeType,
        },
      },
      instruction,
    ])
  );

  const text = result?.response?.text?.();
  if (!text) {
    throw new Error("Empty image analysis response received from Gemini.");
  }

  return text;
}

// -------------------------
// PDF Analysis (Text + Scanned Inline Fallback)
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

async function analyzePdfInline(
  filePath,
  prompt,
  metadata = {},
  history = []
) {
  const model = getModel();
  const pdfBuffer = fs.readFileSync(filePath);
  const formattedHistory = formatHistory(history);

  const instruction = `You are AskAI, an expert document analyst.

Analyze this uploaded PDF document (${metadata.filename || "document.pdf"}, ${metadata.pages ?? "Unknown"} pages) directly using vision/multimodal reading and answer the user's request clearly using Markdown headings and bullet points.
${formattedHistory ? `\nConversation History:\n${formattedHistory}\n` : ""}
User Request:
${prompt}`;

  const result = await withGeminiRetry(() =>
    model.generateContent([
      {
        inlineData: {
          data: pdfBuffer.toString("base64"),
          mimeType: "application/pdf",
        },
      },
      instruction,
    ])
  );

  const text = result?.response?.text?.();
  if (!text) {
    throw new Error("Empty PDF analysis response received from Gemini.");
  }

  return text;
}

module.exports = {
  askGemini,
  streamGemini,
  analyzeImage,
  analyzePdfText,
  analyzePdfInline,
  buildChatPrompt,
  buildEnhancePrompt,
  normalizeEnhanceMode,
  normalizePersona,
  PERSONA_PRESETS,
  MAX_PDF_CONTEXT_CHARS,
};
