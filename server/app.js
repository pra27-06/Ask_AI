const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const cors = require("cors");
const multer = require("multer");

const {
  askGemini,
  streamGemini,
  buildChatPrompt,
  buildEnhancePrompt,
  normalizeEnhanceMode,
  normalizePersona,
} = require("./ai/gemini");
const { uploadRouter } = require("./routes/upload");
const { sessionsRouter } = require("./routes/sessions");
const { isBlocked, funnyReply } = require("./utils/safety");
const { createRateLimiter } = require("./middleware/rateLimit");

const MAX_PROMPT_LENGTH = 15000;

function asMiddleware(fnOrMod, name) {
  if (typeof fnOrMod === "function") return fnOrMod;
  if (fnOrMod && typeof fnOrMod.default === "function") return fnOrMod.default;
  throw new TypeError(`Expected middleware function for "${name}", got ${typeof fnOrMod}`);
}

function validateChatPayload(body) {
  const {
    prompt,
    history = [],
    documentContext = null,
    persona = "general",
  } = body || {};

  if (typeof prompt !== "string" || !prompt.trim()) {
    return { error: "Prompt required" };
  }

  const cleanPrompt = prompt.trim();

  if (cleanPrompt.length > MAX_PROMPT_LENGTH) {
    return {
      error: `Prompt exceeds maximum length of ${MAX_PROMPT_LENGTH} characters.`,
    };
  }

  return {
    cleanPrompt,
    history,
    documentContext,
    persona: normalizePersona(persona),
  };
}

function createApp() {
  const app = express();
  app.set("trust proxy", 1);

  const allowedOrigins = (process.env.CORS_ORIGIN || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  const corsMiddleware = asMiddleware(cors, "cors");
  app.use(
    corsMiddleware({
      origin(origin, callback) {
        if (
          !origin ||
          allowedOrigins.length === 0 ||
          allowedOrigins.includes("*")
        ) {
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

  app.use("/api/upload", uploadRateLimit, asMiddleware(uploadRouter, "uploadRouter"));
  app.use("/api/sessions", asMiddleware(sessionsRouter, "sessionsRouter"));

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

  app.post("/api/chat", aiRateLimit, async (req, res) => {
    try {
      const validated = validateChatPayload(req.body);
      if (validated.error) {
        return res.status(400).json({
          success: false,
          message: validated.error,
        });
      }

      const { cleanPrompt, history, documentContext, persona } = validated;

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
        persona,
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

  app.post("/api/chat/stream", aiRateLimit, async (req, res) => {
    const validated = validateChatPayload(req.body);
    if (validated.error) {
      return res.status(400).json({
        success: false,
        message: validated.error,
      });
    }

    const { cleanPrompt, history, documentContext, persona } = validated;

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    const writeEvent = (payload) => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    if (isBlocked(cleanPrompt)) {
      writeEvent({ token: funnyReply() });
      writeEvent({ done: true });
      return res.end();
    }

    const abortController = new AbortController();

    res.on("close", () => {
      if (!res.writableEnded) {
        abortController.abort();
      }
    });

    try {
      const finalPrompt = buildChatPrompt({
        prompt: cleanPrompt,
        history,
        documentContext,
        persona,
      });

      await streamGemini(finalPrompt, {
        signal: abortController.signal,
        onChunk: (token) => {
          writeEvent({ token });
        },
      });

      if (!abortController.signal.aborted) {
        writeEvent({ done: true });
      }
    } catch (err) {
      if (!abortController.signal.aborted) {
        console.error("Stream Error:", err);
        writeEvent({ error: err.message || "Streaming AI Error" });
      }
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  app.post("/api/enhance", aiRateLimit, async (req, res) => {
    try {
      const { prompt, mode = "balanced" } = req.body || {};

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

      const normalizedMode = normalizeEnhanceMode(mode);

      if (isBlocked(cleanPrompt)) {
        return res.json({
          success: true,
          enhanced: funnyReply(),
          mode: normalizedMode,
        });
      }

      const enhancePrompt = buildEnhancePrompt(cleanPrompt, normalizedMode);
      const enhanced = await askGemini(enhancePrompt);

      res.json({
        success: true,
        enhanced: enhanced.trim(),
        mode: normalizedMode,
      });
    } catch (err) {
      console.error("Enhance Error:", err);

      res.status(500).json({
        success: false,
        message: err.message || "Enhancement Error",
      });
    }
  });

  app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
      const message =
        err.code === "LIMIT_FILE_SIZE"
          ? "File is too large. Maximum allowed size is 20 MB."
          : err.message;
      return res.status(400).json({ success: false, message });
    }

    if (err) {
      return res
        .status(err.message === "Origin not allowed by CORS" ? 403 : 400)
        .json({
          success: false,
          message: err.message || "Bad Request",
        });
    }

    next();
  });

  return app;
}

module.exports = { createApp };
