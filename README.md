# Voyager AI - Voice-First Travel Concierge & Agent Platform ✈️🎙️

[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7+-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-3.4+-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://docker.com)

**Voyager AI** is a production-grade, voice-first autonomous AI travel concierge platform. It turns spoken and written natural-language prompts into rich, actionable, and dynamically modifiable travel itineraries backed by verified live data, authentic destination imagery, sacred temple darshan routes, 24/7 free langar guides, and structured travel tools.

---

## 🌟 Key Features & Capabilities

- **🎙️ Voice-First Ergonomics & Real-Time Interaction:**
  - Sub-second speech recognition with barge-in interruptibility (`cancel()` speech synthesis immediately when speaking).
  - Sound-reactive 3D glowing ambient Orb visualizer responding to microphone audio levels.
  - Dual-output constraint: Spoken responses are strictly concise (<= 40 words, no markdown/hashes/bullets) while the visual display renders rich interactive cards.

- **🛕 Sacred Temples, Roadmaps & Free Langar Guide:**
  - Dedicated pilgrimage and sacred temple coverage for **Varanasi, Ayodhya, Amritsar, Tirupati, Puri, Haridwar, Rishikesh, Shirdi, Mathura, Kedarnath, Ujjain, Madurai, Rameswaram, Somnath, Dwarka**, and more.
  - Authentic **24/7 Langar & Annakshetra** listings with schedules, locations, and satvik menus (e.g. Guru Ka Langar, Annapurna Annakshetra, Ram Rasoi, Tarigonda Annadanam).
  - Clean Dharamshalas, Ashrams, and Pilgrim Trust Stays with transparent rates.

- **📸 Authentic Real-World Destination Imagery:**
  - 60+ curated high-resolution landmark photos representing actual real-world sights (Hawa Mahal in Jaipur, Rumi Darwaza in Lucknow, Golden Temple in Amritsar, Dal Lake in Kashmir, Taj Mahal in Agra, Eiffel Tower in Paris, etc.).
  - Intelligent landscape & archetype fallback resolver for any custom city in the world.

- **🤖 Autonomous Multi-Tool Agent Orchestration:**
  - 7 Standardized Travel Tools:
    1. `WeatherTool`: Multi-day weather forecasts & precipitation probability.
    2. `FlightSearchTool`: Flight searches, airlines, stops, cabin classes, and pricing.
    3. `HotelSearchTool`: Accommodations, star ratings, amenities, and neighborhood filters.
    4. `DestinationSearchTool`: Cultural highlights, etiquette tips, and top districts.
    5. `MapsTool`: Distance, walking/transit durations, and step-by-step navigation routing.
    6. `CurrencyTool`: Real-time cross-currency conversions for USD, EUR, GBP, JPY, CAD, AUD, INR.
    7. `ItineraryTool`: Multi-day schedule generation and surgical delta modifications.
  - Hard 4.0s execution timeout per tool with graceful error normalization and mock/live provider fallbacks.

- **✏️ Conversational Delta Modifications:**
  - Modify specific days or time slots (e.g., *"Make Day 2 afternoon more relaxing and add a temple darshan"*) without corrupting other days.
  - Automatically recalculates day and trip budgets and increments itinerary version numbers (`v1 -> v2`).

- **🏛️ High-End Design System:**
  - Dark-first Obsidian Void & Deep Slate luxury theme tailored to WCAG 2.1 AA standards.
  - Interactive day tabs, time badges color-coded by time of day, and delta flash animations.
  - Export to clean GitHub-Flavored Markdown or JSON.

---

## 📐 System Architecture

```
┌──────────────────────────────────────────────────────────┐
│        Frontend Client (React 19 + TypeScript + Vite)    │
│  - Web Audio & Speech Recognition (STT)                  │
│  - Web Speech Synthesis with Barge-In (TTS)              │
│  - Zustand Stores: voiceStore, chatStore, itineraryStore │
│  - Responsive Dual-Pane Layout (40% Chat / 60% Itinerary)│
└────────────────────────────┬─────────────────────────────┘
                             │ Bi-directional WebSocket / REST
                             ▼
┌──────────────────────────────────────────────────────────┐
│            FastAPI Async Backend Gateway                 │
│  - Realtime WebSocket Voice Hub (/ws/voice)              │
│  - Token-bucket Rate Limiter & Security Middleware       │
│  - Master API v1 Router (/api/v1/...)                    │
└──────────────┬────────────────────────────┬──────────────┘
               │                            │
               ▼                            ▼
┌──────────────────────────────┐  ┌────────────────────────┐
│      Agent Orchestrator      │  │     Data & Caching     │
│  - Intent & Entity Parser    │  │  - PostgreSQL 16 DB    │
│  - LLM Provider Abstraction  │  │  - Redis Session Cache │
│  - 7 Specialized Travel Tools│  │  - SQLAlchemy 2.0 Async│
└──────────────────────────────┘  └────────────────────────┘
```

---

## 🚀 Quick Start (Local Development)

### 1. Prerequisites
- Python 3.11+
- Node.js 18+ and npm
- PostgreSQL & Redis (optional; SQLite & in-memory cache active by default)

### 2. Backend Setup (Run from the **project root**, NOT inside `backend/`)
```bash
# 1. Create virtual environment (only once)
python -m venv .venv

# 2. Activate virtual environment
#    Windows PowerShell:  .\.venv\Scripts\Activate.ps1
#    Windows CMD:         .venv\Scripts\activate.bat
#    macOS / Linux:       source .venv/bin/activate
#    (Note: "python -m env activate" is NOT a valid command.)

# 3. Install dependencies into .venv
python -m pip install -r backend/requirements.txt

# 4. Copy environment configuration
cp .env.example .env

# 5. Run the FastAPI development server from the project root
python -m uvicorn backend.app.main:app --reload --port 8000
```
Or launch both backend + frontend together with one command:
```bash
# Windows batch launcher
start_dev.bat
# OR cross-platform Python launcher
.venv\Scripts\python.exe run.py
```
API Documentation is available at: `http://localhost:8000/docs`

### 3. Frontend Setup
```bash
# 1. Navigate to frontend
cd frontend

# 2. Install dependencies
npm install

# 3. Start Vite dev server
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 🐳 Docker Production Deployment

To run the entire containerized stack (FastAPI Backend + React Frontend + PostgreSQL + Redis) with a single command:

```bash
docker-compose up --build
```
- Web Application: `http://localhost`
- Backend API: `http://localhost:8000`

---

## 🧪 Testing

Run the full backend test suite:
```bash
pytest backend/tests
```

Run the frontend production build verification:
```bash
cd frontend && npm run build
```

---

## 📜 Documentation Index
- [`PRD.md`](./PRD.md) — Product Requirements & Success Metrics
- [`architecture.md`](./architecture.md) — System Architecture, ERD, and Sequence Diagrams
- [`design.md`](./design.md) — UI/UX Design System, Color Tokens, and Screen Layouts
- [`rules.md`](./rules.md) — Strict Engineering, Security, and Anti-Hallucination Guidelines
- [`phases.md`](./phases.md) — Milestone Progress & Phase Deliverables

---

## 📄 License
MIT License. Built with precision and care.
