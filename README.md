<div align="center">

# ⚡ AskAI

### AI Chatbot, Prompt Engineer & Multimodal Document Assistant

Powered by **Google Gemini 2.5 Flash** — enhance raw ideas into structured prompts, chat with conversation memory, analyze images with vision AI, and extract & query PDF documents through a sleek dark/light glassmorphism interface.

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-5-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![Gemini 2.5 Flash](https://img.shields.io/badge/Gemini-2.5_Flash-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev/)

[Features](#-features) • [Architecture](#-architecture) • [Quick Start](#-quick-start) • [API Reference](#-api-reference) • [Deployment](#-deployment)

</div>

---

## ✨ Features

| Capability | What It Does |
| :--- | :--- |
| **💬 Context-Aware AI Chat** | Multi-turn conversations powered by `gemini-2.5-flash` with conversation history, typing loader, and one-click chat reset. |
| **✨ AI Prompt Enhancer** | Rewrites rough prompts into structured, concise, AI-ready prompts (up to 8 clear bullet points) you can edit before sending. |
| **🖼 Vision Image Analysis** | Drag-and-drop or browse `PNG`, `JPG`, `WEBP`, and `GIF` files with live thumbnail previews and multimodal Q&A. |
| **📄 PDF Document Q&A** | Extracts selectable text from PDFs (`pdf-parse` v2) and preserves document context for follow-up questions in the same chat. |
| **🎨 Dark & Light Glassmorphism UI** | Responsive Tailwind CSS v4 interface with cyan & purple accents, persisted theme toggle, Markdown/GFM tables, syntax-highlighted code blocks, and one-click copy. |
| **🛡️ Hardened Backend** | Magic-byte file signature checks, 20 MB upload cap, automatic temp-file cleanup, per-IP rate limiting, prompt length bounds, safety filter, and configurable CORS. |

---

## 🧭 Architecture

```mermaid
flowchart LR
    U["User (React + Vite + Tailwind v4)"] -->|POST /api/enhance| E["Express 5 API"]
    U -->|POST /api/chat + history + pdfContext| E
    U -->|POST /api/upload multipart/form-data| M["Multer + Magic-Byte Check"]
    M -->|Image| G["Gemini 2.5 Flash Vision"]
    M -->|PDF| P["pdf-parse Text Extraction"] --> G
    E --> G
    G -->|Markdown Response| U
```

---

## 🛠 Tech Stack

- **Frontend (`client/`):** React 19, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), React Router DOM 7, Axios, `react-markdown`, `remark-gfm`, `react-syntax-highlighter`
- **Backend (`server/`):** Node.js, Express 5, Google Generative AI SDK (`@google/generative-ai`), Multer, `pdf-parse` v2, CORS, `dotenv`
- **AI Model:** `gemini-2.5-flash`

---

## 📁 Project Structure

```text
AskAI/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AttachmentMenu.jsx   # Image & PDF file picker controls
│   │   │   ├── ChatBubble.jsx       # Markdown, GFM tables, copy & code rendering
│   │   │   ├── ChatInput.jsx        # In-chat composer with drag & drop
│   │   │   ├── CodeBlock.jsx        # Prism syntax highlighting + copy button
│   │   │   ├── FilePreview.jsx      # Image thumbnail & PDF badge preview
│   │   │   ├── SearchBox.jsx        # Landing composer + prompt enhancer
│   │   │   ├── ThemeToggle.jsx      # Persisted dark/light mode switch
│   │   │   └── TypingLoader.jsx     # Animated AI thinking indicator
│   │   ├── pages/
│   │   │   ├── Home.jsx             # Landing page
│   │   │   ├── Chat.jsx             # Conversational workspace
│   │   │   └── NotFound.jsx         # 404 fallback route
│   │   ├── services/api.js          # Axios client (VITE_API_URL)
│   │   ├── utils/files.js           # Client MIME & size validation helpers
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css                # Tailwind v4 + theme tokens
│   ├── .env.example
│   ├── vercel.json                  # SPA rewrite rules for Vercel
│   └── package.json
├── server/
│   ├── ai/gemini.js                 # Gemini chat, vision & PDF prompt builders
│   ├── middleware/rateLimit.js      # Per-IP fixed-window rate limiter
│   ├── routes/upload.js             # Multipart upload, magic-byte check & PDF parser
│   ├── utils/safety.js              # Keyword safety filter
│   ├── uploads/.gitkeep             # Temp upload directory (auto-cleaned)
│   ├── .env.example
│   ├── server.js                    # Express entry point
│   └── package.json
└── .gitignore
```

---

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/pra27-06/Ask_AI.git
cd Ask_AI
```

### 2. Configure Environment Variables

**Backend (`server/.env`):**

```bash
cp server/.env.example server/.env
```

Edit `server/.env` and add your Google Gemini API key:

```env
GEMINI_API_KEY=your_actual_gemini_api_key
PORT=5000
CORS_ORIGIN=http://localhost:5173
RATE_LIMIT_MAX=30
UPLOAD_RATE_LIMIT_MAX=15
```

**Frontend (`client/.env` — optional for local dev):**

```bash
cp client/.env.example client/.env
```

```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Install & Run

Open two terminals:

**Terminal 1 — Backend:**
```bash
cd server
npm install
npm run dev
```
> Server runs on `http://localhost:5000`

**Terminal 2 — Frontend:**
```bash
cd client
npm install
npm run dev
```
> App runs on `http://localhost:5173`

---

## 📡 API Reference

| Method | Endpoint | Purpose | Request Body / Format |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Plain text health banner | — |
| `GET` | `/api/health` | JSON health check | — |
| `POST` | `/api/chat` | Send chat message with history & optional PDF context | `{ "prompt": "...", "history": [], "documentContext": null }` |
| `POST` | `/api/enhance` | Rewrite prompt into an AI-ready prompt | `{ "prompt": "..." }` |
| `POST` | `/api/upload` | Analyze an uploaded image or PDF (max 20 MB) | `multipart/form-data` (`file`, `prompt`, optional `history`) |

### Example `POST /api/chat`

```json
{
  "prompt": "Explain closures in JavaScript concisely",
  "history": [
    { "sender": "user", "message": "Hi!" },
    { "sender": "ai", "message": "Hello! How can I help?" }
  ]
}
```

---

## 🔒 Security & Reliability

- **File Validation:** Checks both declared MIME type and file **magic bytes** (`%PDF-`, PNG, JPEG, GIF, WEBP) before passing files to Gemini or `pdf-parse`.
- **Zero File Retention:** Uploaded temporary files are always deleted inside a `finally` block after processing.
- **Rate Limiting:** Configurable per-IP limits (`429 Too Many Requests` + `Retry-After` headers).
- **Safe Defaults:** `15,000`-character prompt cap, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `CORS_ORIGIN` allowlisting.

---

## ☁️ Deployment

### Backend on Render
1. Create a **Web Service** from `pra27-06/Ask_AI`.
2. Set **Root Directory** to `server`.
3. **Build Command:** `npm install`
4. **Start Command:** `npm start`
5. Add environment variables: `GEMINI_API_KEY` and `CORS_ORIGIN=https://your-vercel-app.vercel.app`.

### Frontend on Vercel
1. Import `pra27-06/Ask_AI` on Vercel.
2. Set **Root Directory** to `client` (SPA routing is preconfigured via `client/vercel.json`).
3. Add environment variable: `VITE_API_URL=https://your-render-service.onrender.com/api`.

---

<div align="center">
Built with ❤️ using React, Express & Google Gemini
</div>
