# ZYRION – AI Creative Studio

> **"Imagine It. Create It. Experience It."**

ZYRION is a full-stack, chat-first AI Creative Studio web application built for the **GoStudio.ai Product Engineering Intern** assignment. Powered by the official **fal Agent SDK** (`@fal-ai/client`), ZYRION transforms natural language ideas into conversational creative workflows, prompt refinement, reference-image editing, and AI-generated visual assets inside a sleek, futuristic dark-purple studio workspace

---

## Main Features (Version 1 Scope)

- **Futuristic Studio UI**: Dark obsidian and purple-glow interface (`#08060D`, `#050408`, `#100B16`, `#15101C`, `#A855F7`, `#6366F1`) with responsive desktop collapsible sidebar and mobile slide-over drawer.
- **Official fal Agent SDK Integration**: Real-time Server-Sent Events (SSE) streaming via `createFalClient().agent.stream(...)`, multi-turn conversation continuation (`conversation` ID), task cancellation (`agent.responses.cancel`), and state recovery (`agent.responses.retrieve`).
- **Interactive Agent Questions & Approvals**: Handles `response.pending_inputs` (clarification choices and approval gates) via `agent.responses.answer(...)`.
- **End-to-End Image Generation**: Natural-language text-to-image generation through the fal Agent SDK with live progress cards (`"Your imagination is becoming reality..."`), full-screen lightbox preview, image download, one-click Regenerate, and Create Variation.
- **Reference Image Upload & Editing**: Upload PNG/JPG/WEBP/GIF files (up to 10 MB) to fal CDN via `fal.storage.upload(...)` on the backend and send them as `input_image` attachments to the agent for image-to-image edits or variations.
- **Configuration & Model Selection**: Top-bar AI Model Selector populated from `agent.models.listAgentModels()` and `agent.models.list(...)`, plus aspect ratio (`1:1`, `16:9`, `9:16`, `4:3`), output resolution (`720p`, `1080p`, `2K`, `4K`), and review-before-generating overrides (`generation_settings_overrides`).
- **Local Conversation History & Library**: Automatic `LocalStorage` persistence for active chats, archived chats, project folders, rename/delete/archive actions, and a dedicated Creation Library view.
- **Secure Backend Architecture**: `FAL_KEY` is loaded strictly on the Node.js/Express backend and never exposed to React or browser code.

---

## Version 2 – Future Roadmap

The following features are intentionally deferred to Version 2 to keep Version 1 focused on a reliable, production-polished end-to-end chat and image-generation experience within the 1–2 day assignment scope:

1. **AI Video Generation** — Text-to-video and image-to-video pipelines (deferred due to longer async job durations and higher credit consumption during V1 prototyping).
2. **Advanced Video Editing** — Timeline trimming, multi-clip stitching, and frame-level restyling.
3. **Video Uploads & Reference Processing** — Uploading large video files and extracting keyframes.
4. **AI Presentation Generation** — Automated slide deck creation (`Presentation Studio`, currently marked *Coming Soon* in V1).
5. **Developer Assistant** — Code generation and live component sandbox (`Dev Assistant`, currently marked *Coming Soon* in V1).
6. **User Authentication** — OAuth / account login and multi-user sessions.
7. **Cloud Conversation History** — Database-backed persistence across devices (replacing V1 browser `LocalStorage`).
8. **Saved Creative Skills** — Custom reusable agent instructions and presets via `agent.skills`.
9. **Advanced Model Selection** — Per-step parameter schemas dynamically rendered from `agent.models.capabilities(...)`.
10. **Audio Generation** — Music, TTS, and sound effects workflows.
11. **3D Generation** — Image-to-3D asset generation and interactive 3D previewing.
12. **Team Collaboration** — Shared workspaces, commenting, and conversation sharing policies.

---

## Technology Stack

### Frontend
- **React 18** + **TypeScript**
- **Vite 6**
- **Tailwind CSS 3**
- **Lucide React** icons

### Backend
- **Node.js** + **Express.js** + **TypeScript** (`tsx`)
- **Official fal Agent SDK**: `@fal-ai/client` (`1.11.0-alpha.4`)
- **Multer** (in-memory multipart upload validation)
- **dotenv** & **cors**

### Storage (Version 1)
- Browser **`LocalStorage`** for conversation history, project workspaces, configuration preferences, and generated image references.

---

## Screenshots

> Add screenshots of your running ZYRION instance here after starting the frontend and backend servers:
> - Welcome Screen (Glowing Orb, Quick Actions, Feature Cards)
> - Active Chat & Image Generation Result Card
> - Creation Library & Configuration Modal

---

## Project Folder Structure

```text
AI_Application/
├── .gitignore
├── README.md
├── PROJECT_WRITEUP.md
├── backend/
│   ├── .env                   # Local secret key (gitignored; create/edit manually)
│   ├── .env.example           # Environment template
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── config/
│       │   ├── env.ts         # Loads and validates FAL_KEY from .env
│       │   └── falClient.ts   # Initializes createFalClient({ credentials })
│       ├── middleware/
│       │   └── errorHandler.ts# Maps SDK/HTTP/upload errors safely
│       ├── routes/
│       │   ├── chat.ts        # SSE streaming chat, answer, retrieve, cancel
│       │   ├── health.ts      # GET /api/health
│       │   ├── models.ts      # GET /api/models & capabilities
│       │   └── upload.ts      # POST /api/upload -> fal.storage.upload
│       ├── services/
│       │   └── agentService.ts# fal Agent SDK orchestration & serialization
│       ├── types/
│       │   └── api.ts
│       └── server.ts          # Express app entrypoint
└── frontend/
    ├── index.html
    ├── package.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── tsconfig.json
    ├── vite.config.ts         # Proxies /api/* to http://localhost:3001
    └── src/
        ├── App.tsx
        ├── index.css
        ├── main.tsx
        ├── types/
        │   └── studio.ts
        ├── services/
        │   ├── api.ts         # Fetch + SSE stream client + image downloader
        │   └── storage.ts     # LocalStorage persistence helpers
        └── components/
            ├── ChatWorkspace.tsx
            ├── ComingSoonModal.tsx
            ├── ConfigModal.tsx
            ├── ImageLightbox.tsx
            ├── LibraryView.tsx
            ├── PendingInputCard.tsx
            ├── PromptComposer.tsx
            ├── ResultCard.tsx
            ├── SettingsModal.tsx
            ├── Sidebar.tsx
            └── TopNav.tsx
```

---

## Installation & Setup

### Prerequisites
- **Node.js** `v20+` (or `v22.22+` recommended by fal Agent SDK)
- **npm** `v10+`
- A **fal.ai API key** with the **`AGENT` permission preset** enabled (available from [fal.ai/dashboard/keys](https://fal.ai/dashboard/keys)).

### 1. Install Backend Dependencies

```bash
cd backend
npm install
```

### 2. Install Frontend Dependencies

```bash
cd frontend
npm install
```

### 3. Environment Variable Setup

Copy `backend/.env.example` to `backend/.env` (if not already present) and insert your fal.ai API key:

```env
FAL_KEY=your_fal_agent_api_key_here
PORT=3001
FRONTEND_ORIGIN=http://localhost:5173
```

> **Security Note:** Never commit `.env` or expose `FAL_KEY` in frontend `VITE_*` variables. `.gitignore` excludes `.env` and `.env.*` while preserving `.env.example`.

---

## Running the Application

### Quick Start on Windows

Double-click `start.bat` (or run `.\start.bat` in the project root). It checks Node.js, ensures `backend/.env` and `node_modules` exist, starts both the backend (`http://localhost:3001`) and frontend (`http://localhost:5173`), and opens ZYRION in your browser.

### Manual Start (Two Terminals)

### Terminal 1 – Start the Backend

```bash
cd backend
npm run dev
```

The Express server starts at `http://localhost:3001` and logs whether `FAL_KEY` is configured (without printing the key).

### Terminal 2 – Start the Frontend

```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser. Vite automatically proxies `/api/*` requests to `http://localhost:3001`.

---

## How to Test fal Integration & Generate an Image

1. Verify backend health:
   ```bash
   curl http://localhost:3001/api/health
   ```
   Confirm `"falConfigured": true`.
2. Verify model discovery with your `AGENT`-preset key:
   ```bash
   curl http://localhost:3001/api/models
   ```
   You should receive JSON containing `agentModels` and `imageModels`.
3. In the ZYRION UI (`http://localhost:5173`):
   - Click **Create Image** or type `"Generate a futuristic city at sunset."` in the `"Ask anything..."` composer and press **Enter**.
   - Watch the agent stream its response and display the live progress card (`"Your imagination is becoming reality..."`).
   - Once complete, preview, download, regenerate, or create a variation of the generated image.

---

## Known Limitations (Version 1)

- **API Key Permission & Credit Requirement**: The official fal Agent SDK (`https://fal.ai/api/agent-v2/sdk`) requires a `FAL_KEY` created with the **`AGENT` permission preset** and an active fal.ai credit balance. Standard inference-only keys return `403 This API key requires the AGENT preset permissions`, and $0 balances return `403 Exhausted balance`.
- **Compatible Free Fallback (`ALLOW_FREE_FALLBACK=true`)**: When `FAL_KEY` is missing, lacks the `AGENT` preset, or has an exhausted balance, the backend transparently falls back to a documented free alternative (`text.pollinations.ai` for conversational creative reasoning + `image.pollinations.ai` for real text-to-image generation, saved locally under `backend/generated_assets/` and served via `/api/assets/*`), while displaying a clear **Free Fallback Mode** notice in the UI. Note that pixel-level `image-to-image` editing and fal's native clarification/approval flows require a funded `AGENT`-preset `FAL_KEY`.
- **Browser-Local Storage**: Conversation history, projects, and Library image references are stored in browser `LocalStorage` and are limited to the current browser and device.
- **Coming Soon Modules**: *Presentation Studio*, *Dev Assistant*, *Voice Input* (microphone button), and *Upgrade to Premium* are scoped out of Version 1 and display clear Version 2 placeholders.
