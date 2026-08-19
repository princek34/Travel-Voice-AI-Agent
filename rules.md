# Strict Engineering & Development Rules
## Travel Voice AI Agent

**Document Version:** 1.0.0  
**Status:** Active & Mandatory for All Phases  

---

## 1. Code Quality & Engineering Standards

### 1.1 Type Safety & Static Typing
* **Frontend (TypeScript):**
  - TypeScript must run in `strict` mode (`strict: true`, `noImplicitAny: true`, `strictNullChecks: true`).
  - Do NOT use `any` unless explicitly wrapping untyped third-party libraries (and document why). Use `unknown` with type narrowing instead.
  - Define all domain interfaces (Trips, Itineraries, Messages, Tool Results) in dedicated `types/` files.
* **Backend (Python):**
  - All Python code must use Python 3.11+ type annotations (`typing.Optional`, `typing.List`, `typing.Dict`, `typing.Union`, `typing.Annotated`).
  - All API request bodies, query params, responses, and tool inputs/outputs MUST be validated via **Pydantic v2** models.
  - No untyped dictionaries passed across service boundaries.

### 1.2 Architecture & Clean Design
* **Separation of Concerns:**
  - Controllers/Routers only handle HTTP/WS transport and status codes.
  - Services contain business logic, agent orchestration, and session management.
  - Repositories encapsulate database queries.
  - Tools encapsulate external API integrations.
* **Small, Single-Responsibility Components:**
  - React components should not exceed 200 lines where practical; extract sub-components (e.g., `ActivityCard`, `TimeBadge`, `WeatherPreview`).
  - Backend service functions should be focused and testable.
* **DRY (Don't Repeat Yourself):**
  - Shared utility functions (currency formatting, date calculations, duration parsing) must live in `utils/`.
* **No Premature Over-Engineering:**
  - Build clean, functional abstractions without 10-layer decorator chains. Keep code readable and debuggable.

---

## 2. Voice & UX Rules

### 2.1 Spoken vs. Visual Dual Output Rule
* **Spoken Response Constraint:**
  - The agent's spoken script (`spoken_text`) MUST be strictly concise (maximum 2–3 sentences, ~35–45 words).
  - Spoken text MUST NOT include markdown formatting, bullet points, asterisks, URLs, or raw coordinates.
  - Example good spoken text: *"I've put together a 4-day itinerary for Tokyo focused on art and food. Days 1 and 2 explore Shibuya and Asakusa, with day 3 reserved for a day trip to Kamakura. Take a look at the timeline on your screen."*
* **Visual Output Requirement:**
  - The visual response (`visual_payload` / `itinerary`) must contain comprehensive, structured details: exact activity times, addresses, pricing breakdowns, transit durations, and weather notes.

### 2.2 Voice State Machine & Feedback
* The UI must reflect unambiguous voice states at all times:
  - `IDLE`: Microphone ready, subtle visual pulse.
  - `LISTENING`: Clear audio visualizer (waveform or glowing orb), user transcription updating in real-time.
  - `PROCESSING`: Pulsing state indicating agent reasoning and tool execution badges.
  - `SPEAKING`: Voice playback active, animated wave; user can tap or speak to interrupt immediately.
  - `ERROR`: Clear human-readable recovery message with fallback to text input.
* **Barge-In / Interruptibility:**
  - Whenever the user taps the mic or starts speaking during agent speech, the client MUST immediately cancel speech synthesis (`window.speechSynthesis.cancel()` or pause audio stream).

---

## 3. AI Agent & Tool Rules

### 3.1 Controlled Tool Execution
* The LLM **NEVER** accesses external internet resources directly.
* All external interactions (flights, hotels, weather, maps, currency, itinerary modifications) MUST go through registered `BaseTool` classes.
* Every tool must have:
  1. A Pydantic schema for input arguments.
  2. Input argument validation.
  3. A hard execution timeout (default: 4.0 seconds).
  4. Structured return schema (`ToolResult`).
  5. Error normalization (never crash the agent on tool failure; return a structured error message).

### 3.2 Grounding & Anti-Hallucination
* **No Fabricated Confirmations:** The agent must never say *"Your flight is booked"* or invent confirmation numbers. The agent is a planning concierge.
* **Clear Distinction of Estimates:**
  - Live data from APIs (e.g. current weather or live flight queries) must be indicated with a `Verified Live` badge.
  - Estimated averages (e.g. general meal costs or hotel price ranges in mock mode) must be labeled as `Estimated`.

### 3.3 Provider Neutrality
* The AI layer must remain decoupled from specific LLM vendors.
* All model calls route through `BaseLLMProvider`. Adding support for Claude, Gemini, GPT-4o, or local Ollama must require only adding a new provider adapter class.

---

## 4. Security & Privacy Rules

### 4.1 Secret Management
* **Zero Secrets in Frontend:** API keys, database credentials, and secret salts must NEVER appear in frontend code, git commits, or client-side environment variables (`VITE_`).
* All secrets reside strictly in the backend `.env` file, loaded securely via `pydantic_settings`.
* A sanitized `.env.example` must be kept up-to-date with dummy values for all required environment variables.

### 4.2 Input Sanitization & Safety
* Sanitize all user inputs to prevent prompt injection parameter overrides.
* Enforce maximum string lengths on user text inputs (e.g. max 1,000 characters per message).
* Never execute `eval()`, `exec()`, or dynamic database query strings constructed from user inputs.

### 4.3 Rate Limiting & Quotas
* Protect agent endpoints with IP-based or session-based rate limiting (e.g., maximum 30 turns per minute per session) to prevent runaway LLM costs.

---

## 5. Persistence & State Management Rules

### 5.1 Non-Destructive Itinerary Mutations
* When a user requests an itinerary modification (e.g. *"Replace afternoon museum on Day 2 with a cooking class"*), the itinerary engine must:
  - Identify the target day and slot surgically.
  - Preserve all untouched days and activities.
  - Recalculate day cost and total trip budget automatically.
  - Increment the itinerary version number.

### 5.2 Stateless Server Scalability
* Store active conversation history in PostgreSQL / Redis session storage rather than relying on in-process memory, allowing seamless horizontal scaling of backend workers.

---

## 6. Testing & Quality Assurance Rules

### 6.1 Testing Requirements
* **Backend Unit Tests:** Every `BaseTool` implementation must have tests verifying parameter validation, successful execution, timeout handling, and mock fallback.
* **Agent Flow Tests:** Mock LLM provider fixtures to test multi-turn conversation logic deterministically without incurring live API costs during automated CI.
* **Frontend Tests:** Component tests for the voice visualizer, message stream, and itinerary timeline.

### 6.2 Error Logging Standards
* Log all exceptions with full stack traces and contextual metadata (e.g. `conversation_id`, `tool_name`, `turn_index`).
* Never log sensitive user credentials, API keys, or raw personal data in logs.

---

## 7. Version Control & Git Discipline

* **Commit Messages:** Follow the Conventional Commits specification:
  - `feat(agent): add currency conversion tool with live fallback`
  - `fix(voice): handle speech synthesis cancellation on barge-in`
  - `docs(arch): update database ERD with itinerary versions`
  - `refactor(ui): extract ActivityCard component with Tailwind tokens`
* **Phase-Driven Progression:** Do not skip ahead into subsequent phases until previous phase deliverables and acceptance tests are verified.
