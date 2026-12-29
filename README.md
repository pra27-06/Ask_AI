<div align="center">

# ⚡ AskAI

### Smart Prompt Enhancer, Voice-to-Prompt, Real-Time Streaming Chat & Multimodal AI Assistant

**Turn vague or spoken ideas into 10/10 AI responses.** AskAI pairs a ChatGPT-style streaming workspace with a built-in **Smart Prompt Enhancer**, **Voice Dictation (`🎙 Mic`)**, **SQLite + `localStorage` persistence**, and **Image / Text & Scanned PDF analysis** powered by **Google Gemini 2.5 Flash**.

[![AskAI CI](https://github.com/pra27-06/Ask_AI/actions/workflows/ci.yml/badge.svg)](https://github.com/pra27-06/Ask_AI/actions/workflows/ci.yml)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-5-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![SQLite](https://img.shields.io/badge/SQLite-Persistent-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://sqlite.org/)
[![Gemini 2.5 Flash](https://img.shields.io/badge/Gemini-2.5_Flash-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev/)

[Problem Statement](#-problem-statement) • [Key Features](#-key-features) • [Engineering Highlights](#-engineering-highlights) • [Tech Stack](#-tech-stack) • [Local Setup](#-local-setup) • [Deployment](#-deployment)

</div>

---

## 🎯 Problem Statement

Most people get mediocre answers from AI chatbots not because the model is weak, but because rough, under-specified prompts lack clarity, structure, and format guidance.

**AskAI** solves this directly inside the prompt composer: type or **speak (`🎙 Mic`)** a rough idea, auto-detect or pick an enhancement style (**Balanced**, **Detailed**, **Concise**, or **Coding**), click **✨ Enhance Prompt** (with **⇄ Compare** and **↩ Undo**), and stream the answer token-by-token in real time.

---

## ✨ Key Features

- **✨ Smart Prompt Enhancer (Hero Feature)**
  - **4 Modes:** `Balanced` (default), `Detailed`, `Concise`, and `Coding` — with **automatic `Coding` mode detection** when code syntax or technical terms are entered.
  - **Natural Prompt Rewriting:** Produces clean, human-sounding prompts without robotic template headings.
  - **Before/After Compare & Undo:** Toggle **⇄ Compare** to inspect Original vs. Enhanced side-by-side, or revert in one click with **↩ Undo**.
  - **Prompt Library (`📚 Templates`):** Built-in starter templates plus custom user-saved templates in `localStorage`.
- **🎙 Voice-to-Prompt Dictation**
  - Browser-native **Web Speech API** microphone button in both Home and Chat composers so users can speak commands directly into the prompt box.
- **⚡ Real-Time Streaming Chat (`POST /api/chat/stream`)**
  - Token-by-token Server-Sent Events (SSE) streaming from Gemini 2.5 Flash with **⏹ Stop Generating** (`AbortController`).
  - **✏️ Edit & Resend** user messages, **↻ Regenerate** AI replies, **response latency + word count stats**, Markdown/GFM tables, and Prism syntax-highlighted code blocks with copy buttons.
  - **Custom Personas:** Switch assistant behavior per chat (`General`, `Senior Engineer`, `Patient Tutor`, `Career Coach`).
- **🗂️ ChatGPT-Style Sidebar & Hybrid Persistence**
  - Collapsible sidebar with **+ New Chat**, **🔍 live search**, **📌 pin-to-top**, **✏️ inline rename**, **🗑 delete**, and **⬇ Export to `.md`**.
  - Dual persistence: instant `localStorage` cache backed by **SQLite** (`/api/sessions`).
- **📎 Multimodal Image & PDF Analysis**
  - Drag-and-drop or browse **Images** (`PNG`, `JPG`, `WEBP`, `GIF`) and **PDFs** up to `20 MB`.
  - Extracts selectable PDF text (`pdf-parse` v2) for follow-up Q&A, and automatically falls back to **Gemini multimodal inline PDF reading** for scanned/image-based PDFs.
- **🌗 Dark & Light Theme**
  - Responsive Tailwind CSS v4 glassmorphism UI across Home, Chat, and Sidebar.

---

## 🧠 Engineering Highlights

| Area | Implementation |
| :--- | :--- |
| **Token Streaming & Cancellation** | `model.generateContentStream()` piped over SSE (`text/event-stream`) with `X-Accel-Buffering: no`, `ReadableStream` parsing, and `AbortController` cleanup (`res.on("close")`). |
| **Resilient Upstream Retries** | Automatic exponential backoff retry (`withGeminiRetry`) on transient Gemini `503 Service Unavailable` spikes. |
| **Scanned PDF Multimodal Fallback** | Extracts text via `pdf-parse` v2 first; when no selectable text is found, seamlessly routes the PDF buffer as `inlineData` (`application/pdf`) to Gemini Vision. |
| **Magic-Byte File Validation** | Verifies file signatures (`%PDF-`, PNG, JPEG, GIF, WEBP) before processing uploads, rejecting spoofed extensions with `400 Bad Request`. |
| **Zero-Retention Uploads** | Multer temporary files are always deleted inside a `finally` block. |
| **Per-IP Rate Limiting & Security** | Fixed-window rate limiter (`30 req/min` AI, `15 req/min` uploads) with `X-RateLimit-*` headers, `15,000`-char prompt bounds, `CORS_ORIGIN` allowlist, and security headers. |
| **Automated Tests & CI** | `node --test` API & SQLite test suite + GitHub Actions CI running lint, build, and tests on every push to `main`. |

---

## 🧭 Architecture

```mermaid
flowchart LR
    U["React + Vite + Tailwind v4"] -->|"POST /api/enhance (mode)"| E["Express 5 API"]
    U -->|"POST /api/chat/stream (SSE + persona)"| E
    U -->|"GET/PUT/DELETE /api/sessions"| DB[("SQLite DB")]
    U -->|"POST /api/upload (multipart)"| M["Multer + Magic-Byte Check"]
    M -->|"Image"| G["Gemini 2.5 Flash"]
    M -->|"Text PDF"| P["pdf-parse v2"] --> G
    M -->|"Scanned PDF Fallback"| G
    E --> G
    G -->|"Token Stream / Markdown"| U
```

---

## 🛠 Tech Stack

- **Frontend:** React 19, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), React Router DOM 7, Axios, Web Speech API, `react-markdown`, `remark-gfm`, `react-syntax-highlighter`
- **Backend:** Node.js, Express 5, `@google/generative-ai`, Multer, `pdf-parse` v2, SQLite (`sqlite` + `sqlite3`), CORS, `dotenv`
- **AI Model:** `gemini-2.5-flash`
- **Testing & CI:** Node built-in test runner (`node --test`), ESLint, GitHub Actions

---

## 📁 Project Structure

```text
AskAI/
├── .github/workflows/ci.yml             # Automated CI (server tests + client lint/build)
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AttachmentMenu.jsx       # Image & PDF file picker
│   │   │   ├── ChatBubble.jsx           # Streaming Markdown, Edit, Regenerate, Stats & Copy
│   │   │   ├── ChatInput.jsx            # In-chat composer, Mic, Templates, Enhancer & Stop
│   │   │   ├── ChatSidebar.jsx          # Search, Pin, Rename, Delete & New Chat sidebar
│   │   │   ├── CodeBlock.jsx            # Prism syntax highlighting + copy code button
│   │   │   ├── FilePreview.jsx          # Image thumbnail & PDF size preview chip
│   │   │   ├── MicButton.jsx            # Voice dictation toggle button
│   │   │   ├── PromptCompareCard.jsx    # Before vs. Enhanced prompt comparison view
│   │   │   ├── PromptEnhancerControls.jsx # 4-mode selector, Enhance, Compare & Undo
│   │   │   ├── PromptTemplatesMenu.jsx  # Saved Prompt Library popover
│   │   │   ├── SearchBox.jsx            # Home hero composer, Mic & Enhancer
│   │   │   ├── ThemeToggle.jsx          # Persisted dark/light mode toggle
│   │   │   └── TypingLoader.jsx         # Pre-stream animated loader
│   │   ├── hooks/
│   │   │   ├── usePromptEnhancer.js     # Auto-mode detection, Enhance, Compare & Undo
│   │   │   └── useSpeechToText.js       # Web Speech API dictation hook
│   │   ├── pages/
│   │   │   ├── Chat.jsx                 # Streaming workspace, Personas, Export & SQLite sync
│   │   │   ├── Home.jsx                 # Landing page
│   │   │   └── NotFound.jsx             # 404 route
│   │   ├── services/api.js              # Axios, SSE streamChat & /sessions client
│   │   ├── utils/
│   │   │   ├── chatStorage.js           # localStorage persistence & Markdown export
│   │   │   ├── files.js                 # Client MIME & 20 MB validation
│   │   │   └── promptTemplates.js       # Saved prompt templates store
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
├── server/
│   ├── ai/gemini.js                     # Streaming, enhance modes, personas, vision & PDF
│   ├── database/db.js                   # SQLite sessions schema & queries
│   ├── middleware/rateLimit.js          # Per-IP fixed-window rate limiter
│   ├── routes/
│   │   ├── sessions.js                  # /api/sessions CRUD routes
│   │   └── upload.js                    # Multer, magic-byte check, pdf-parse & scanned fallback
│   ├── tests/api.test.js                # Node test runner API & SQLite integration suite
│   ├── utils/safety.js                  # Prompt safety filter
│   ├── uploads/.gitkeep
│   ├── .env.example
│   ├── server.js                        # Express 5 app factory & entrypoint
│   └── package.json
└── .gitignore
```

---

## 🚀 Local Setup

### 1. Clone & Configure Environment Variables

```bash
git clone https://github.com/pra27-06/Ask_AI.git
cd Ask_AI
```

Create `server/.env` from `server/.env.example`:

```env
GEMINI_API_KEY=your_google_gemini_api_key
PORT=5000
CORS_ORIGIN=http://localhost:5173
RATE_LIMIT_MAX=30
UPLOAD_RATE_LIMIT_MAX=15
```

*(Optional)* Create `client/.env` from `client/.env.example`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 2. Install, Run & Test

**Terminal 1 — Backend (`http://localhost:5000`):**
```bash
cd server
npm install
npm test
npm run dev
```

**Terminal 2 — Frontend (`http://localhost:5173`):**
```bash
cd client
npm install
npm run lint
npm run dev
```

---

## 📡 API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | JSON health check |
| `POST` | `/api/enhance` | Rewrite prompt with `mode` (`balanced`, `detailed`, `concise`, `coding`) |
| `POST` | `/api/chat/stream` | Stream Gemini 2.5 Flash tokens via SSE (`text/event-stream`) with `persona` |
| `POST` | `/api/chat` | Standard JSON chat endpoint (non-streaming) |
| `POST` | `/api/upload` | Analyze uploaded Image or PDF (text extraction + scanned vision fallback, max `20 MB`) |
| `GET/PUT/DELETE` | `/api/sessions` | SQLite persistent chat session CRUD |

---

## ☁️ Deployment

- **Backend (Render):** Root directory `server`, Build Command `npm install`, Start Command `npm start`, env vars `GEMINI_API_KEY` and `CORS_ORIGIN`.
- **Frontend (Vercel):** Root directory `client` (SPA rewrites preconfigured in `client/vercel.json`), env var `VITE_API_URL=https://<your-render-app>.onrender.com/api`.
