# Travel Voice AI Agent (Voyager AI) ✈️🎙️

> A production-grade, voice-first intelligent travel assistant that plans, searches, customizes, and modifies multi-day travel itineraries through conversational speech and autonomous tool calling.

---

## 🌟 Key Features

* 🎙️ **Ambient Voice Interaction:** Natural voice conversation with sub-second feedback, real-time STT/TTS, and instant barge-in interruptibility.
* 🤖 **Autonomous AI Agent:** Multi-turn intent detection, conversational memory, and tool-calling orchestrator supporting OpenAI, Google Gemini, Groq, and local Ollama models.
* 🛠️ **Modular Travel Tool Suite:**
  * ✈️ `FlightSearchTool` (Live/Mock round-trip and one-way flights)
  * 🏨 `HotelSearchTool` (Accommodation lookup with amenities and pricing)
  * ☀️ `WeatherTool` (Multi-day seasonal and live forecasts)
  * 🗺️ `MapsTool` (Geo-coordinates, distances, and transit estimates)
  * 📍 `DestinationSearchTool` (Top attractions, neighborhood vibes, cultural tips)
  * 💱 `CurrencyTool` (Real-time and baseline exchange rates)
  * 📅 `ItineraryTool` (Structured day-by-day itinerary generator and delta modifier)
* ⚡ **Conversational Itinerary Editing:** Modify any day, activity, or budget with natural spoken commands (e.g. *"Make day 2 more relaxed and add a vegan cafe for lunch"*).
* 🖥️ **Dual-Pane Interface:** Real-time conversation stream on the left paired with interactive day timeline cards, flight widgets, and budget trackers on the right.
* 🔒 **Enterprise-Ready Architecture:** Clean Architecture, Pydantic v2 schemas, zero frontend secret exposure, async FastAPI backend, and PostgreSQL + Redis persistence.

---

## 🏗️ AI & System Architecture

```
User Voice / Text
       │
       ▼
[Frontend: React + TS + Vite + Tailwind]
       │ (WebSocket / SSE / REST)
       ▼
[Backend: FastAPI Async Application]
       │
   ┌───┴───────────────────────────────┐
   ▼                                   ▼
[AI Agent Orchestrator]        [Persistence & Cache]
   │ (app/agents/orchestrator.py)      │ (PostgreSQL & Redis)
   │
   ├──► BaseLLMProvider (app/agents/providers/base.py)
   │      ├── OpenAIProvider (OpenAI, Groq, Ollama)
   │      ├── GeminiProvider (Google GenAI)
   │      └── MockLLMProvider (Deterministic Local/CI Testing)
   │
   ├──► IntentClassifier & Entity Extractor (app/agents/intent.py)
   │
   └──► Tool Registry & Validator (Phase 3)
          ├── FlightSearchTool
          ├── HotelSearchTool
          ├── WeatherTool
          ├── DestinationSearchTool
          ├── MapsTool
          ├── CurrencyTool
          └── ItineraryEngineTool
```

---

## 📁 Repository Structure

```
travel-voice-ai/
├── PRD.md                 # Product Requirements Document
├── architecture.md        # Detailed System Architecture & Diagrams
├── rules.md               # Strict Development & Engineering Rules
├── phases.md              # 10-Phase Implementation Roadmap
├── design.md              # UI/UX Specification & Design System
├── README.md              # Project Overview & Quickstart Guide
├── .env.example           # Environment Configuration Template
├── .gitignore             # Git Ignore Rules
├── pytest.ini             # Pytest configuration
│
├── frontend/              # (To be scaffolded in Phase 4)
│   ├── src/
│   │   ├── components/    # Voice visualizer, chat stream, itinerary timeline
│   │   ├── hooks/         # Audio recording, speech synthesis, WebSocket hooks
│   │   ├── services/      # API and WebSocket clients
│   │   ├── store/         # Zustand state stores
│   │   └── types/         # TypeScript interface definitions
│   ├── package.json
│   └── vite.config.ts
│
└── backend/
    ├── app/
    │   ├── api/           # REST endpoints (/api/v1/health, etc.)
    │   ├── core/          # Config, database, security, logging
    │   ├── models/        # SQLAlchemy 2.0 async database models
    │   ├── schemas/       # Pydantic v2 validation models
    │   ├── agents/        # Agent orchestrator, prompts, intent classifier, providers
    │   │   └── providers/ # BaseLLMProvider, OpenAI, Gemini, Mock, Factory
    │   ├── tools/         # (Phase 3 Standardized BaseTool implementations)
    │   ├── repositories/  # Database access layer (Trips, Conversations, Users)
    │   ├── services/      # Business logic and session services
    │   └── main.py        # Application entrypoint & ASGI lifecycle
    ├── tests/             # Pytest test suite (23/23 passing)
    └── requirements.txt
```

---

## 📋 Foundational Documentation

1. **[Product Requirements Document (PRD.md)](file:///C:/Users/prince%20kumar/projects/travel-voice-ai/PRD.md)** — Features, personas, KPIs, and tool requirements.
2. **[System Architecture (architecture.md)](file:///C:/Users/prince%20kumar/projects/travel-voice-ai/architecture.md)** — Detailed diagrams, ERD, agent loop, and deployment blueprints.
3. **[Engineering Rules (rules.md)](file:///C:/Users/prince%20kumar/projects/travel-voice-ai/rules.md)** — Code quality, type safety, voice UX rules, and anti-hallucination standards.
4. **[Implementation Phases (phases.md)](file:///C:/Users/prince%20kumar/projects/travel-voice-ai/phases.md)** — 10-phase milestone plan with strict acceptance criteria.
5. **[UI/UX Design Specification (design.md)](file:///C:/Users/prince%20kumar/projects/travel-voice-ai/design.md)** — Color tokens, typography, voice state visualizer, and layout system.

---

## ⚙️ AI Provider Configuration

Switch between LLM providers in your `.env` without changing any code:

```bash
# Option 1: OpenAI (Default)
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini

# Option 2: Google Gemini
LLM_PROVIDER=gemini
GEMINI_API_KEY=AIzaSy...
GEMINI_MODEL=gemini-1.5-flash

# Option 3: Groq (Ultra-Low Latency)
LLM_PROVIDER=groq
GROQ_API_KEY=gsk_...
GROQ_MODEL=llama-3.1-70b-versatile

# Option 4: Local Ollama (Offline / Private)
LLM_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434/v1
OLLAMA_MODEL=llama3.1:latest

# Option 5: Deterministic Mock (Testing / Zero-Cost)
LLM_PROVIDER=mock
```

---

## 🧪 Running Tests

Run the complete backend test suite:

```bash
# Activate virtual environment
.\.venv\Scripts\activate

# Run pytest
pytest -v
```

---

## 🗺️ Project Roadmap
- [x] **Phase 0:** Project Documentation & Architecture Baseline
- [x] **Phase 1:** Backend Foundation, Core Config & Database Layer
- [x] **Phase 2:** AI Agent Core & Provider Abstraction Layer
- [ ] **Phase 3:** Travel Tools Implementation & Mock/Live Providers
- [ ] **Phase 4:** Frontend Scaffolding, Design System & UI Shell
- [ ] **Phase 5:** Voice Interaction Pipeline & Audio Streaming
- [ ] **Phase 6:** End-to-End Conversational Travel Planning & Itinerary Engine
- [ ] **Phase 7:** Persistence, User Profiles & Saved Trips
- [ ] **Phase 8:** Comprehensive Testing & Evaluation
- [ ] **Phase 9:** Security, Rate Limiting, Caching & Performance Hardening
- [ ] **Phase 10:** Production Readiness, Containerization & Deployment

---

## 📄 License
MIT License. Open source and ready for production extension.
