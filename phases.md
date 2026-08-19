# Phased Implementation Plan
## Travel Voice AI Agent

**Document Version:** 1.0.0  
**Methodology:** Incremental, Test-Driven, Phase-Gated Engineering  

---

## Roadmap Overview

```
Phase 0 ──► Phase 1 ──► Phase 2 ──► Phase 3 ──► Phase 4 ──► Phase 5 ──► Phase 6 ──► Phase 7 ──► Phase 8 ──► Phase 9 ──► Phase 10
 (Docs)    (Backend)    (Agent)     (Tools)      (UI)      (Voice)    (Planner)    (DB/State)   (Testing)  (Security)   (Deploy)
```

---

## Phase 0: Project Setup, Documentation & Architectural Baseline

### Objective
Establish a complete architectural foundation, engineering guidelines, UI design specifications, and environment configuration templates before writing application code.

### Tasks
- [x] Create `PRD.md` with complete product requirements and NFRs.
- [x] Create `architecture.md` with system diagrams, API contracts, ERD, and data flows.
- [x] Create `rules.md` detailing coding standards, security, voice UX, and anti-hallucination rules.
- [x] Create `phases.md` outlining the 10-phase milestone plan.
- [x] Create `design.md` specifying color palette, typography, voice UI, and responsive layouts.
- [x] Create `README.md`, `.gitignore`, and `.env.example`.

### Deliverables
- Full set of 5 foundational markdown documents + root configuration files.

### Acceptance Criteria
- All 5 documents are internally consistent, referenced properly, and adhere to production-quality standards without placeholder text.

### Dependencies
- None.

### Testing Requirements
- Markdown linting and architectural review.

---

## Phase 1: Backend Foundation, Core Config & Database Layer

### Objective
Scaffold the FastAPI async application structure, configure environment loading with Pydantic Settings, establish database connections with SQLAlchemy 2.0 and Alembic, and provide basic health check routes.

### Tasks
- Initialize Python backend directory structure (`app/core`, `app/api`, `app/models`, `app/schemas`, `app/repositories`, `app/services`).
- Set up `requirements.txt` with FastAPI, Uvicorn, SQLAlchemy, Asyncpg, Alembic, Pydantic v2, Pydantic-Settings, and HTTPX.
- Implement `app/core/config.py` loading `.env` variables safely.
- Implement `app/core/database.py` with async engine and session factory.
- Create SQLAlchemy declarative models: `User`, `Conversation`, `Message`, `Trip`, `Itinerary`, `ItineraryDay`, `ItineraryActivity`, `ToolExecution`.
- Configure Alembic migrations and verify baseline schema creation.
- Implement `/api/v1/health` and `/api/v1/health/db` endpoints.

### Deliverables
- Functional FastAPI server runnable via `uvicorn app.main:app --reload`.
- Database migration script creating initial tables.
- Passing health check endpoints returning 200 OK.

### Acceptance Criteria
- Server starts cleanly without errors.
- Database tables can be created and queried asynchronously.
- Environment variables are strictly validated with descriptive error messages if missing.

### Dependencies
- Phase 0 documentation.

### Testing Requirements
- Unit tests verifying database connection lifecycle and health check API status.

---

## Phase 2: AI Agent Core & Provider Abstraction Layer

### Objective
Build the AI Agent reasoning engine, LLM provider abstraction, prompt management system, and conversational state manager.

### Tasks
- Define `BaseLLMProvider` abstract base class with async `generate_response` and streaming capabilities.
- Implement `OpenAIProvider` supporting OpenAI, Groq, local Ollama, or OpenAI-compatible endpoints.
- Implement `GeminiProvider` using Google GenAI SDK as an alternative provider.
- Create `app/agents/prompts.py` containing system prompts, voice brevity instructions, travel planning guidelines, and output formatting rules.
- Build `app/agents/orchestrator.py` managing the reasoning loop, tool call detection, and multi-turn message history.
- Implement intent classification and entity extraction utilities in `app/agents/intent.py`.

### Deliverables
- Decoupled AI Agent service that takes conversation history and returns structured reasoning and tool execution instructions.
- Configurable provider switching via `LLM_PROVIDER` in `.env`.

### Acceptance Criteria
- Agent correctly formats tool-calling requests for LLMs.
- Dual-response generation (`spoken_text` <= 45 words + `visual_markdown`).
- Seamless switching between providers without altering agent logic.

### Dependencies
- Phase 1 (Backend foundation & schemas).

### Testing Requirements
- Unit tests with mocked LLM responses validating prompt formatting, intent detection, and JSON schema extraction.

---

## Phase 3: Travel Tools Implementation & Mock/Live Providers

### Objective
Implement the 7 core travel tools with standardized inputs, Pydantic validation, timeouts, error recovery, and both mock and live API capabilities.

### Tasks
- Implement `BaseTool` abstract class in `app/tools/base.py` with validation, timeout enforcement (4.0s), and error normalization.
- Implement `FlightSearchTool`: search flights by origin, destination, dates, budget, cabin class (Live: Amadeus/Skyscanner API; Fallback: rich mock dataset).
- Implement `HotelSearchTool`: search accommodations by city, dates, budget, rating, amenities.
- Implement `WeatherTool`: fetch multi-day weather forecasts and temperature ranges (Live: OpenWeatherMap / OpenMeteo; Fallback: realistic seasonal mock).
- Implement `DestinationSearchTool`: fetch attraction highlights, cultural tips, top neighborhoods.
- Implement `MapsTool`: calculate distances, transit durations, and coordinates.
- Implement `CurrencyTool`: convert budgets between global fiat currencies (USD, EUR, GBP, JPY, CAD, AUD, INR).
- Implement `ItineraryTool`: construct and validate day-by-day JSON itineraries.
- Create `ToolRegistry` to register and dispatch tool calls dynamically.

### Deliverables
- 7 fully functional, isolated, and typed travel tools.
- Central `ToolRegistry` exposing OpenAI-compatible tool schemas.

### Acceptance Criteria
- All tools execute within < 4.0s or return graceful timeout errors.
- Mock providers return realistic, geographically coherent data when API keys are absent.
- 100% parameter validation coverage with Pydantic.

### Dependencies
- Phase 2 (Agent Core & Schemas).

### Testing Requirements
- Comprehensive test suite for all 7 tools testing valid input, invalid input, timeouts, and mock data integrity.

---

## Phase 4: Frontend Scaffolding, Design System & UI Shell

### Objective
Set up the React + Vite + TypeScript frontend, configure Tailwind CSS with custom design tokens from `design.md`, and build core UI components.

### Tasks
- Initialize Vite React TypeScript project in `frontend/`.
- Configure Tailwind CSS with custom HSL color palette (Obsidian, Warm Sand, Ocean Teal, Coral Sunset), typography, and animations.
- Set up Zustand stores: `voiceStore`, `chatStore`, `itineraryStore`, `tripStore`.
- Implement common UI components: `Button`, `Card`, `Badge`, `Modal`, `Tooltip`, `LoadingSkeleton`.
- Build application layout: `Header`, `Sidebar` (recent trips, preferences), `MainWorkspace`, `StatusBar`.
- Build `ChatStream` and `MessageBubble` supporting Markdown rendering and tool badges.
- Build `ItineraryView` component with interactive day tabs, activity timeline cards, time tags, cost summaries, and weather widgets.

### Deliverables
- High-fidelity, responsive frontend application running on `http://localhost:5173`.
- Reusable UI component library matching the design specification.

### Acceptance Criteria
- Mobile and desktop responsive layouts render cleanly.
- Visual components match `design.md` specifications.
- Zustand store handles mock chat and itinerary state updates smoothly.

### Dependencies
- Phase 0 (`design.md`).

### Testing Requirements
- Component rendering tests and Vite build verification (`npm run build`).

---

## Phase 5: Voice Interaction Pipeline & Audio Streaming

### Objective
Integrate the voice capture, speech recognition, audio visualizer, text-to-speech engine, and real-time WebSocket communication.

### Tasks
- Implement `useVoiceRecorder` hook supporting Web Speech API `SpeechRecognition` with fallback to `MediaRecorder`.
- Implement `useSpeechSynthesis` hook with voice selection, speed control, and instant barge-in cancellation (`cancel()`).
- Build `OrbVisualizer` and `AudioWaveform` animated components in React for `IDLE`, `LISTENING`, `PROCESSING`, `SPEAKING`, and `ERROR` states.
- Implement FastAPI WebSocket endpoint (`/ws/voice`) handling real-time audio/text messages and state broadcasting.
- Connect frontend WebSocket client to backend voice stream with auto-reconnection.
- Build interrupt handling: pressing the microphone or speaking while the agent is talking halts TTS immediately and starts a new turn.

### Deliverables
- Fully working voice interaction loop: User speaks -> STT -> WebSocket -> Agent -> Spoken TTS + Visual response.

### Acceptance Criteria
- Voice state transitions occur in < 150ms.
- Barge-in immediately stops audio playback.
- Clear visual feedback on screen during all voice states.

### Dependencies
- Phase 3 (Tools) & Phase 4 (Frontend UI).

### Testing Requirements
- Browser voice loop validation, STT event handlers, and WebSocket message lifecycle tests.

---

## Phase 6: End-to-End Conversational Travel Planning & Itinerary Engine

### Objective
Connect the full end-to-end flow: multi-turn voice/text planning, autonomous tool selection, dynamic itinerary generation, and conversational delta modifications.

### Tasks
- Implement multi-turn conversational trip builder:
  - Collects missing requirements (destination, dates, budget, vibe).
  - Triggers `FlightSearchTool`, `HotelSearchTool`, `WeatherTool`, `DestinationSearchTool` concurrently.
  - Assembles structured multi-day itinerary via `ItineraryTool`.
- Implement Conversational Itinerary Modification Engine:
  - Interprets delta commands (e.g. *"Make day 2 more relaxing"*, *"Swap lunch on day 3 to sushi"*, *"Add a museum in the morning"*).
  - Updates specific day activity lists while keeping remaining days intact.
  - Automatically recalculates costs and schedules.
- Connect visual flight and hotel cards in chat stream with direct details.
- Add export/share feature (export itinerary to JSON/Markdown/Printable PDF view).

### Deliverables
- Complete end-to-end voice and text travel planning application.
- Dynamic conversational editing of multi-day itineraries.

### Acceptance Criteria
- User can plan a full 3–7 day trip through voice alone.
- Itinerary updates reflect instantly on the UI without page reload.
- Dual output rule verified: Spoken response is brief (<45 words); visual screen displays full rich plan.

### Dependencies
- Phase 2, 3, 4, 5.

### Testing Requirements
- End-to-end multi-turn scenario tests: trip generation, tool invocation, and delta modification verification.

---

## Phase 7: Persistence, User Profiles & Saved Trips

### Objective
Persist user sessions, conversation histories, trip plans, versioned itineraries, and user preferences in PostgreSQL.

### Tasks
- Implement CRUD repositories and API routes for `trips`, `conversations`, and `itineraries`.
- Implement versioned itinerary saving (enabling undo/redo and history timeline).
- Implement user preference management (home airport, preferred currency, dietary preferences, travel pace).
- Integrate backend persistence with Zustand store so page refreshes restore active trip and chat history.

### Deliverables
- Persistent database storage for all conversations and travel plans.
- History sidebar allowing users to load and switch between past trips.

### Acceptance Criteria
- All chat messages, tool outputs, and generated itineraries persist across browser reloads.
- Itinerary revisions are tracked with version numbers.

### Dependencies
- Phase 1 (Database) & Phase 6 (Itinerary Engine).

### Testing Requirements
- Integration tests for trip CRUD, itinerary versioning, and preference storage.

---

## Phase 8: Testing & Quality Assurance

### Objective
Execute a rigorous multi-tier testing strategy covering unit tests, API integration tests, agent reasoning tests, and frontend end-to-end flows.

### Tasks
- **Backend Unit Tests:** Pytest test suite for all tools, schema validators, prompt formatters, and utility functions.
- **Agent Evaluation Suite:** Test cases evaluating intent classification accuracy, tool argument extraction, and spoken text brevity.
- **API Tests:** Test all REST endpoints and WebSocket protocols using `httpx.AsyncClient` and `pytest-asyncio`.
- **Frontend Unit & Component Tests:** Vitest tests for stores, voice state machine, and itinerary rendering.
- **End-to-End Tests:** Simulated voice/text user journeys testing trip creation and modification.

### Deliverables
- Automated test suites for both backend and frontend with high test coverage.
- CI test execution scripts.

### Acceptance Criteria
- All tests pass deterministically.
- 0 linting or type errors (`mypy`/`ruff` for Python, `tsc` for TypeScript).

### Dependencies
- Phases 1 through 7.

### Testing Requirements
- Full test suite run (`pytest` and `npm run test`).

---

## Phase 9: Security, Rate Limiting, Caching & Performance Hardening

### Objective
Optimize performance, reduce latency, implement Redis caching for tool responses, and enforce robust security boundaries.

### Tasks
- Implement Redis caching for weather, destination info, currency rates, and flight estimates to reduce redundant API calls and latency.
- Add IP-based and session-based rate limiting on LLM and tool endpoints.
- Apply security hardening: input length validation, prompt injection guardrails, CORS lockdown, security headers.
- Optimize frontend bundle size, lazy-load heavy components, and ensure 60 FPS audio visualizer animations.

### Deliverables
- Cached tool pipeline delivering sub-50ms responses for cached queries.
- Rate-limited and sanitized API endpoints.

### Acceptance Criteria
- Cached queries return within < 100ms.
- Rate limit triggers with 429 Too Many Requests when threshold exceeded.
- Security headers and sanitized inputs verified.

### Dependencies
- Phases 1 through 8.

### Testing Requirements
- Load and rate limit tests, cache hit/miss verification tests.

---

## Phase 10: Production Readiness, Containerization & Deployment

### Objective
Prepare the application for production deployment with Docker, docker-compose, environment validation, health monitoring, and documentation.

### Tasks
- Create multi-stage `Dockerfile` for Python FastAPI backend.
- Create multi-stage `Dockerfile` with Nginx for React frontend.
- Create `docker-compose.yml` orchestrating FastAPI, React, PostgreSQL, and Redis.
- Add production logging configuration and OpenTelemetry-ready tracing hooks.
- Create deployment guides for Cloud platforms (Docker, Render, Fly.io, AWS, GCP).
- Finalize production `README.md` and user manual.

### Deliverables
- Complete containerized deployment setup with one-command launch (`docker-compose up`).
- Production-ready documentation and operational runbook.

### Acceptance Criteria
- `docker-compose up` builds and runs the entire stack smoothly.
- Frontend, Backend, Database, and Cache communicate seamlessly in containerized network.

### Dependencies
- All prior phases.

### Testing Requirements
- Smoke tests on running Docker containers.
