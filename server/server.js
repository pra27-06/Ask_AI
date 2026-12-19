const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const cors = require("cors");
const multer = require("multer");

const { askGemini, buildChatPrompt } = require("./ai/gemini");
const uploadRoute = require("./routes/upload");
const { isBlocked, funnyReply } = require("./utils/safety");
const { createRateLimiter } = require("./middleware/rateLimit");

const app = express();
app.set("trust proxy", 1);

// =========================================
// Security & CORS Middleware
// =========================================

const allowedOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests with no Origin header (curl/server-to-server) or when CORS_ORIGIN is unset
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes("*")) {
        return callback(null, true);
      }
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Origin not allowed by CORS"));
    },
  })
);

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  next();
});

app.use(express.json({ limit: "2mb" }));

const aiRateLimit = createRateLimiter({
  windowMs: 60 * 1000,
  max: Number(process.env.RATE_LIMIT_MAX || 30),
  message: "Too many AI requests. Please wait a minute before trying again.",
});

const uploadRateLimit = createRateLimiter({
  windowMs: 60 * 1000,
  max: Number(process.env.UPLOAD_RATE_LIMIT_MAX || 15),
  message: "Too many file uploads. Please wait a minute before trying again.",
});

app.use("/api/upload", uploadRateLimit, uploadRoute);

// =========================================
// Health Checks
// =========================================

app.get("/", (req, res) => {
  res.send("🚀 AskAI Backend Running");
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

// =========================================
// Chat API
// =========================================

const MAX_PROMPT_LENGTH = 15000;

app.post("/api/chat", aiRateLimit, async (req, res) => {
  try {
    const { prompt, history = [], documentContext = null } = req.body || {};

    if (typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({
        success: false,
        message: "Prompt required",
      });
    }

    const cleanPrompt = prompt.trim();

    if (cleanPrompt.length > MAX_PROMPT_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Prompt exceeds maximum length of ${MAX_PROMPT_LENGTH} characters.`,
      });
    }

    if (isBlocked(cleanPrompt)) {
      return res.json({
        success: true,
        reply: funnyReply(),
      });
    }

    const finalPrompt = buildChatPrompt({
      prompt: cleanPrompt,
      history,
      documentContext,
    });

    const reply = await askGemini(finalPrompt);

    res.json({
      success: true,
      reply,
    });
  } catch (err) {
    console.error("Chat Error:", err);

    res.status(500).json({
      success: false,
      message: err.message || "AI Error",
    });
  }
});

// =========================================
// Prompt Enhancer
// =========================================

app.post("/api/enhance", aiRateLimit, async (req, res) => {
  try {
    const { prompt } = req.body || {};

    if (typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({
        success: false,
        message: "Prompt required",
      });
    }

    const cleanPrompt = prompt.trim();

    if (cleanPrompt.length > MAX_PROMPT_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Prompt exceeds maximum length of ${MAX_PROMPT_LENGTH} characters.`,
      });
    }

    if (isBlocked(cleanPrompt)) {
      return res.json({
        success: true,
        enhanced: funnyReply(),
      });
    }

    const enhancePrompt = `You are one of the world's best AI Prompt Engineers.

Rewrite the user's prompt into a powerful AI-ready prompt.

Rules:
• Keep original meaning.
• Improve clarity.
• Add missing context.
• Add role if helpful.
• Add output format.
• Add constraints.
• Keep it SHORT.
• Maximum 8 bullet points.
• No paragraphs.
• Return ONLY the improved prompt.

User Prompt:
${cleanPrompt}
`;

    const enhanced = await askGemini(enhancePrompt);

    res.json({
      success: true,
      enhanced,
    });
  } catch (err) {
    console.error("Enhance Error:", err);

    res.status(500).json({
      success: false,
      message: err.message || "Enhancement Error",
    });
  }
});

// =========================================
// Error Handling Middleware (Multer / JSON / CORS)
// =========================================

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "File is too large. Maximum allowed size is 20 MB."
        : err.message;
    return res.status(400).json({ success: false, message });
  }

  if (err) {
    return res.status(err.message === "Origin not allowed by CORS" ? 403 : 400).json({
      success: false,
      message: err.message || "Bad Request",
    });
  }

  next();
});

// =========================================
// Start Server
// =========================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Server Running on ${PORT}`);
});
