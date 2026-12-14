# ZYRION – AI Creative Studio
## Product Engineering Write-Up

**Role:** Product Engineering Intern Assignment (GoStudio.ai)  
**Product:** ZYRION – AI Creative Studio (*"Imagine It. Create It. Experience It."*)

---

### 1. User Problems Addressed
Creators, designers, and marketers frequently struggle with fragmented generative AI workflows:
- **Prompt friction:** Traditional image generators require memorizing model-specific keywords, aspect-ratio flags, and parameter syntax rather than collaborating in natural language.
- **Disconnected iteration:** Refining prompts, uploading a reference image for edits, and tracking past experiments across sessions often requires switching between multiple tools.
- **Opaque execution:** Users often see generic loading spinners with no clarity on what step the AI is taking or whether it needs clarification before spending generation credits.

### 2. Product Idea
ZYRION reimagines image creation as an **intelligent, conversational creative workspace** rather than a static form. Users converse naturally with an AI creative partner powered by the official **fal Agent SDK** (`@fal-ai/client`), which interprets intent, refines creative direction, asks clarifying questions or requests approval when needed, selects or respects preferred models, generates visuals, and organizes outputs inside a dark futuristic studio interface.

### 3. Features Selected for Version 1
To deliver a reliable, end-to-end product within a 1–2 day engineering budget, Version 1 ships:
1. **Studio UI & Welcome Experience:** Collapsible sidebar, top model/configuration bar, animated glowing orb, quick actions (*Create Image*, *Brainstorm*, *Make a Plan*), and feature cards.
2. **Real-Time Streaming Agent Chat:** SSE streaming via `agent.stream()`, multi-turn `conversation` continuity, task cancellation, and response recovery.
3. **Interactive Pending-Input Handling:** Live UI for agent clarification questions and approval confirmations (`agent.responses.answer()`).
4. **End-to-End Text-to-Image Generation:** Result cards with live status (`"Your imagination is becoming reality..."`), image lightbox preview, download, regenerate, and variation workflows.
5. **Reference Image Upload & Editing:** Validated image uploads via `fal.storage.upload()` passed as `input_image` content blocks to the agent.
6. **Configuration & Local History:** Aspect ratio/resolution/model overrides, `LocalStorage` conversation history (rename, archive, delete, projects), and a Creation Library view.
7. **Secure Key Architecture:** Strict server-side `FAL_KEY` isolation with user-friendly error mapping.

### 4. Reasons for Prioritization
- **End-to-end depth over surface breadth:** A working, real-API chat-to-image loop with streaming, error recovery, and downloads proves far higher product value than half-built mockups across multiple modalities.
- **Trust & Security:** Keeping `FAL_KEY` strictly on the Express backend and validating inputs before calling fal prevents credential leaks and wasted credits.
- **Conversational leverage:** Integrating `agent.responses.answer()` and `generation_settings_overrides` highlights what differentiates an *Agent* from a simple inference wrapper.

### 5. Features Deferred to Version 2
- **AI Video, Audio, and 3D Studios:** Deferred due to longer generation times, higher credit cost, and specialized media players.
- **Presentation Studio & Dev Assistant:** Scoped as polished *Coming Soon* states so users clearly understand the studio's multi-modal vision without encountering dead buttons.
- **User Authentication & Cloud Sync:** Replaced in Version 1 with zero-friction `LocalStorage` persistence so evaluators can run the app immediately without database setup.
- **Voice Input & Custom Agent Skills:** Deferred until core text + image workflows are validated.

### 6. Technical Implementation
- **Backend (`Node.js` + `Express` + `TypeScript`):**
  - Instantiates `createFalClient({ credentials })` in `src/config/falClient.ts` using `FAL_KEY` from `backend/.env`.
  - Streams atomic `AgentResponseView` snapshots over Server-Sent Events (`POST /api/chat` and `POST /api/chat/answer`).
  - Uploads reference images via `multer` (10 MB limit, MIME-type validated) into `fal.storage.upload(new Blob(...))` (`POST /api/upload`).
  - Exposes `GET /api/models` (`agent.models.listAgentModels()` and `agent.models.list()`), `GET /api/chat/responses/:id`, and `POST /api/chat/responses/:id/cancel`.
  - Maps missing keys, invalid/insufficient permissions (401/403), credit limits (402), validation errors, and network failures to clean client JSON errors without leaking secrets.
- **Frontend (`React` + `TypeScript` + `Vite` + `Tailwind CSS`):**
  - Custom SSE reader consumes live snapshots and renders streaming text, tool/reasoning activity badges, pending input cards, and generation result cards.
  - Manages persistent conversations, project folders, and library assets in `LocalStorage`.

### 7. Main Challenges
- **SDK Contract Precision:** `@fal-ai/client` (`1.11.0-alpha.4`) uses snapshot-based streaming (`AgentResponseView` with `fal.phase`, `pending_inputs`, `artifacts`, and `fal.operation` items) rather than delta-only token chunks. Reading the SDK's TypeScript definitions directly ensured exact alignment with `AgentRequest`, `AgentGenerationSettingsOverrides`, and `AgentAnswer`.
- **Credential & Permission Boundaries:** Testing against fal's live endpoint revealed that keys without the `AGENT` preset return `403 This API key requires the AGENT preset permissions` on `agent-v2/sdk`, and accounts without billing credits return `403 Exhausted balance`. To ensure evaluators can still test the full end-to-end chat and image-generation flow without paid fal credits, ZYRION implements a clearly documented compatible fallback (`fallbackService.ts` using Pollinations free text/image endpoints when `ALLOW_FREE_FALLBACK=true`) whenever the primary fal Agent SDK returns `401`/`402`/`403` or `MISSING_FAL_KEY`.

### 8. What I Learned
- **Designing around async agent state machines:** Building UIs for agents requires modeling `queued`, `in_progress`, `waiting_for_input`, `completed`, `failed`, and `cancelled` phases cleanly, plus graceful recovery and cancellation.
- **Balancing product polish with strict scoping:** Shipping a cohesive V1 with honest boundaries, clean security hygiene, and clear V2 roadmapping delivers a far stronger user experience than over-promising unverified features.
