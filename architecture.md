# System Architecture Document
## Travel Voice AI Agent

**Architecture Version:** 1.0.0  
**Target Environment:** Local Development & Production Cloud Deployment  

---

## 1. High-Level Architecture Overview

The **Travel Voice AI Agent** is architected as an asynchronous, event-driven, decoupled client-server platform optimized for low-latency conversational AI and voice streaming. 

```mermaid
graph TB
    subgraph Client["Frontend Client (React + TypeScript + Vite)"]
        UI["Modern UI / Itinerary View"]
        AudioEngine["Web Audio / Speech Engine (STT/TTS)"]
        WSClient["WebSocket / SSE Client"]
        ClientState["State Store (Zustand)"]
    end

    subgraph Gateway["API & Communication Gateway"]
        FastAPIGateway["FastAPI Async Gateway"]
        AuthMiddleware["Auth & Rate Limiter"]
        WSHub["WebSocket Connection Hub"]
    end

    subgraph CoreBackend["Backend Application Services (Python FastAPI)"]
        ConvMgr["Conversation & Context Manager"]
        AgentOrch["AI Agent Orchestrator"]
        PromptEngine["Prompt & Guardrails Engine"]
        MemoryMgr["Short-Term / Long-Term Memory"]
    end

    subgraph ToolLayer["Agent Tool Layer (Provider Abstraction)"]
        ToolRegistry["Tool Registry & Validator"]
        FlightTool["FlightSearchTool"]
        HotelTool["HotelSearchTool"]
        WeatherTool["WeatherTool"]
        DestTool["DestinationTool"]
        MapTool["MapsTool"]
        CurrencyTool["CurrencyTool"]
        ItineraryTool["ItineraryEngineTool"]
    end

    subgraph AIProviders["LLM & Speech Provider Abstraction"]
        LLMAdapter["OpenAI-Compatible LLM Adapter"]
        OpenAI["OpenAI / Groq / Gemini / Ollama"]
        TTSProvider["Web Speech / Cloud TTS Engine"]
    end

    subgraph DataStore["Data & Cache Layer"]
        PG[(PostgreSQL Database)]
        RedisCache[(Redis Session & Cache)]
    end

    AudioEngine -->|Voice Stream / Transcripts| WSClient
    WSClient <-->|Bi-directional WS / SSE| WSHub
    UI -->|REST Operations| FastAPIGateway
    WSHub --> ConvMgr
    FastAPIGateway --> AuthMiddleware --> ConvMgr
    ConvMgr <--> MemoryMgr
    MemoryMgr <--> RedisCache
    MemoryMgr <--> PG
    ConvMgr --> AgentOrch
    AgentOrch <--> PromptEngine
    AgentOrch <--> LLMAdapter
    LLMAdapter <--> OpenAI
    AgentOrch --> ToolRegistry
    ToolRegistry --> FlightTool
    ToolRegistry --> HotelTool
    ToolRegistry --> WeatherTool
    ToolRegistry --> DestTool
    ToolRegistry --> MapTool
    ToolRegistry --> CurrencyTool
    ToolRegistry --> ItineraryTool
    ToolLayer <--> RedisCache
    CoreBackend --> PG
```

---

## 2. Frontend Architecture (Web Client)

### 2.1 Technology Stack
* **Framework:** React 18 / 19 with TypeScript (Strict mode enabled).
* **Build Tool:** Vite for instantaneous HMR and optimized tree-shaken production bundles.
* **Styling:** Tailwind CSS with custom HSL design tokens (supporting both dark and light modes with dark-first priority).
* **State Management:** Zustand for lightweight, decoupled state slices (`useVoiceStore`, `useChatStore`, `useItineraryStore`, `useTripStore`).
* **Icons & Animation:** Lucide React for consistent icons; Framer Motion for micro-interactions and audio wave animations.
* **Audio Layer:** Web Audio API with native `webkitSpeechRecognition` / `SpeechRecognition` and `speechSynthesis` fallback, extensible to WebRTC / PCM streaming.

### 2.2 Frontend Component Architecture
```
frontend/src/
├── assets/                  # Static media, icons, vector assets
├── components/
│   ├── common/              # Button, Input, Modal, Card, Badge, Tooltip
│   ├── voice/               # OrbVisualizer, MicButton, VoiceStatusIndicator, Waveform
│   ├── chat/                # ChatStream, MessageBubble, SpokenAudioPlayer, ToolBadge
│   ├── itinerary/           # ItineraryView, DayTimeline, ActivityCard, CostSummary
│   ├── travel/              # FlightCard, HotelCard, WeatherWidget, CurrencyWidget
│   └── layout/              # Header, Sidebar, MainLayout, StatusBar
├── hooks/                   # useVoiceRecorder, useSpeechSynthesis, useWebSocket, useItinerary
├── services/                # api.ts, ws.ts, speech.ts, storage.ts
├── store/                   # voiceStore.ts, chatStore.ts, itineraryStore.ts, tripStore.ts
├── types/                   # itinerary.ts, voice.ts, chat.ts, tools.ts, api.ts
└── utils/                   # formatters.ts, audioUtils.ts, constants.ts
```

---

## 3. Backend Architecture (FastAPI & Agent Engine)

### 3.1 Architecture Overview
The backend follows Clean Architecture principles, ensuring complete decoupling between transport layers (REST / WebSocket), business logic (Services, Agent Orchestration), data access (Repositories), and external integrations (Tools).

```
backend/
├── app/
│   ├── api/
│   │   ├── v1/
│   │   │   ├── endpoints/   # voice.py, chat.py, trips.py, itineraries.py, tools.py, health.py
│   │   │   └── router.py    # Master API v1 router
│   │   └── ws/
│   │       └── voice_ws.py  # Realtime WebSocket voice/chat gateway
│   ├── core/
│   │   ├── config.py        # Pydantic BaseSettings (.env loading)
│   │   ├── security.py      # CORS, JWT/API key validation, input sanitization
│   │   ├── database.py      # SQLAlchemy 2.0 async engine & sessionmaker
│   │   └── logging.py       # Structured JSON logging & OpenTelemetry hooks
│   ├── models/              # SQLAlchemy database entities (User, Conversation, Message, Trip, Itinerary)
│   ├── schemas/             # Pydantic validation schemas (requests, responses, tool I/O)
│   ├── agents/
│   │   ├── orchestrator.py  # Main Agent loop, reasoning, tool dispatching
│   │   ├── prompts.py       # System prompts, role definitions, formatting rules
│   │   ├── intent.py        # Intent classifier and entity extractor
│   │   └── providers/       # LLM Provider adapters (OpenAI, Gemini, Anthropic, Ollama)
│   ├── tools/
│   │   ├── base.py          # BaseTool abstract class with validation & timeout
│   │   ├── flight_tool.py   # Flight search tool
│   │   ├── hotel_tool.py    # Hotel search tool
│   │   ├── weather_tool.py  # Weather forecast tool
│   │   ├── destination_tool.py # Destination attractions & metadata
│   │   ├── maps_tool.py     # Proximity and geo routing tool
│   │   ├── currency_tool.py # Currency exchange rate tool
│   │   └── itinerary_tool.py# Itinerary generation & delta patcher
│   ├── services/            # ConversationService, TripService, AudioService, CacheService
│   ├── repositories/        # Async CRUD data access repositories
│   └── main.py              # Application entrypoint & middleware lifecycle
├── tests/
└── requirements.txt
```

---

## 4. AI Agent & Tool Execution Architecture

### 4.1 Agent Processing Loop

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Client as Frontend (Voice/Text)
    participant WS as FastAPI WebSocket Hub
    participant Agent as Agent Orchestrator
    participant LLM as LLM Provider (OpenAI/Gemini/Anthropic)
    participant Registry as Tool Registry
    participant Tool as Specialized Travel Tool
    participant Cache as Redis / Memory
    participant DB as PostgreSQL DB

    User->>Client: Speaks prompt ("Plan 3 days in Rome under $1500")
    Client->>Client: Speech-to-Text conversion
    Client->>WS: Send JSON {type: "voice_turn", text: "..."}
    WS->>Agent: Process message with Conversation History
    Agent->>Cache: Fetch active session context & preferences
    Agent->>LLM: Send system prompt + history + tool schemas
    LLM-->>Agent: Function Call: flight_search + weather_forecast
    Agent->>WS: Emit state: {status: "executing_tools", tools: ["flight_search", "weather"]}
    WS->>Client: Display animated tool execution badge
    
    par Parallel Tool Execution
        Agent->>Registry: Execute flight_search(origin="JFK", dest="FCO")
        Registry->>Tool: FlightSearchTool.run()
        Tool-->>Agent: Flight options data
    and
        Agent->>Registry: Execute weather_forecast(city="Rome")
        Registry->>Tool: WeatherTool.run()
        Tool-->>Agent: Weather forecast data
    end

    Agent->>LLM: Send tool execution outputs
    LLM-->>Agent: Final structured response {spoken_text: "...", visual_markdown: "...", itinerary_patch: {...}}
    Agent->>DB: Persist Message & updated Itinerary
    Agent->>WS: Stream response payload
    WS->>Client: Stream tokens + emit itinerary JSON
    Client->>Client: Text-to-Speech synthesis (speaks concise audio)
    Client->>User: Audio playback + rich visual cards updated
```

### 4.2 LLM Provider Abstraction
To prevent vendor lock-in, all LLM interactions are mediated by a unified `BaseLLMProvider` interface:

```python
class BaseLLMProvider(ABC):
    @abstractmethod
    async def generate_response(
        self,
        messages: List[Dict[str, Any]],
        tools: Optional[List[Dict[str, Any]]] = None,
        temperature: float = 0.7,
        stream: bool = False
    ) -> AgentResponse:
        pass
```

Implementations:
- `OpenAIProvider` (Supports GPT-4o, GPT-4o-mini, Groq Llama 3, Local Ollama via OpenAI API compatibility)
- `GeminiProvider` (Google GenAI Gemini 1.5/2.0 API)
- `AnthropicProvider` (Claude 3.5 Sonnet)

### 4.3 Standardized Tool Abstraction (`BaseTool`)
All agent tools inherit from a strictly typed base class:

```python
class BaseTool(ABC):
    name: str
    description: str
    parameters_schema: Type[BaseModel]
    timeout_seconds: float = 4.0

    @abstractmethod
    async def execute(self, params: BaseModel) -> ToolResult:
        pass

    async def run(self, raw_input: Dict[str, Any]) -> ToolResult:
        # 1. Pydantic validation
        # 2. Timeout wrapping with asyncio.wait_for
        # 3. Try/except error normalization
        # 4. Structured logging and caching check
        ...
```

---

## 5. Voice Interaction Pipeline

### 5.1 Voice Turn Flow
1. **Audio Capture:** The client captures 16kHz/48kHz audio using `MediaRecorder` or Web Speech API.
2. **Speech Recognition:**
   - *Default Browser Mode:* Web Speech API `SpeechRecognition` performs real-time client-side STT with zero latency.
   - *Backend Mode (Optional upgrade):* Audio chunks streamed via WebSocket to backend Whisper / Deepgram service.
3. **Turn Processing:** STT transcript triggers agent processing.
4. **Dual Output Generation:**
   - **Spoken Text (`spoken_text`):** Max 2-3 short, conversational sentences specifically optimized for auditory listening (no bullet points, no markdown hashes).
   - **Visual Payload (`visual_payload`):** Rich Markdown, structured itinerary JSON, flight/hotel cards, and interactive interactive widgets.
5. **Speech Synthesis (TTS):**
   - Client-side `window.speechSynthesis` with natural voice selection.
   - Optional backend neural TTS (e.g. OpenAI TTS / ElevenLabs) streamed over WebSocket.
6. **Interrupt Handling (Barge-In):** Any new microphone activity instantly triggers `speechSynthesis.cancel()` or audio buffer flush.

---

## 6. Database Architecture & Data Models

### 6.1 Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    USERS ||--o{ CONVERSATIONS : has
    USERS ||--o{ TRIPS : owns
    USERS ||--o{ USER_PREFERENCES : configures
    CONVERSATIONS ||--o{ MESSAGES : contains
    TRIPS ||--o{ ITINERARIES : contains
    ITINERARIES ||--o{ ITINERARY_DAYS : contains
    ITINERARY_DAYS ||--o{ ITINERARY_ACTIVITIES : contains
    CONVERSATIONS ||--o{ TOOL_EXECUTIONS : records

    USERS {
        uuid id PK
        string email
        string full_name
        timestamp created_at
        timestamp updated_at
    }

    USER_PREFERENCES {
        uuid id PK
        uuid user_id FK
        string home_currency
        string default_origin
        string travel_style
        string dietary_restrictions
        jsonb preferences_json
        timestamp updated_at
    }

    CONVERSATIONS {
        uuid id PK
        uuid user_id FK
        uuid active_trip_id FK
        string title
        string status
        timestamp created_at
        timestamp updated_at
    }

    MESSAGES {
        uuid id PK
        uuid conversation_id FK
        string role
        text content
        text spoken_text
        jsonb tool_calls_json
        timestamp created_at
    }

    TRIPS {
        uuid id PK
        uuid user_id FK
        string title
        string destination
        string origin
        date start_date
        date end_date
        integer traveler_count
        numeric total_budget
        string currency
        string status
        timestamp created_at
        timestamp updated_at
    }

    ITINERARIES {
        uuid id PK
        uuid trip_id FK
        integer version
        numeric total_estimated_cost
        jsonb budget_breakdown_json
        boolean is_active
        timestamp created_at
    }

    ITINERARY_DAYS {
        uuid id PK
        uuid itinerary_id FK
        integer day_number
        date date
        string theme
        string weather_forecast
        timestamp created_at
    }

    ITINERARY_ACTIVITIES {
        uuid id PK
        uuid day_id FK
        string time_slot
        string title
        text description
        string location_name
        float latitude
        float longitude
        integer duration_minutes
        numeric estimated_cost
        string category
        integer sort_order
    }

    TOOL_EXECUTIONS {
        uuid id PK
        uuid conversation_id FK
        string tool_name
        jsonb input_parameters
        jsonb output_result
        integer execution_time_ms
        boolean is_success
        timestamp created_at
    }
```

---

## 7. API Architecture (REST & WebSocket)

### 7.1 REST Endpoints
* `POST /api/v1/chat/message`: Send text/voice transcript message, receive agent response.
* `POST /api/v1/trips`: Create a new travel plan.
* `GET /api/v1/trips/{trip_id}`: Retrieve trip details with active itinerary.
* `GET /api/v1/trips/{trip_id}/itinerary`: Fetch full structured itinerary.
* `PATCH /api/v1/trips/{trip_id}/itinerary`: Manually patch or update itinerary days.
* `POST /api/v1/tools/execute`: Direct tool execution endpoint for testing/manual invoke.
* `GET /api/v1/health`: System health and provider availability check.

### 7.2 WebSocket Protocol (`/ws/voice`)
Bidirectional JSON messages over WebSocket:
- **Client -> Server:**
  - `{"type": "voice_start"}`: Signals user started speaking.
  - `{"type": "voice_chunk", "text": "partial or final STT transcript"}`: Transcribed text.
  - `{"type": "voice_interrupt"}`: Signals user interrupted agent playback.
- **Server -> Client:**
  - `{"type": "agent_state", "state": "listening"|"thinking"|"executing_tools"|"speaking"}`
  - `{"type": "tool_start", "tool": "flight_search"}`
  - `{"type": "tool_end", "tool": "flight_search", "success": true}`
  - `{"type": "text_delta", "delta": "..."}`: Streaming visual text.
  - `{"type": "spoken_response", "text": "..."}`: Final spoken utterance for TTS.
  - `{"type": "itinerary_update", "itinerary": {...}}`: Structured payload for UI state update.

---

## 8. Security, Error Handling & Observability

### 8.1 Security Controls
1. **Zero Client Secrets:** All external API keys (OpenAI, Amadeus, Weather, Places) reside strictly in backend `.env`.
2. **Input Validation:** Strict Pydantic models validate all incoming requests, preventing prompt injection parameter pollution.
3. **CORS:** Explicit origin whitelisting in FastAPI middleware.
4. **Rate Limiting:** In-memory or Redis token-bucket limiter per client IP.

### 8.2 Error Handling & Resilience Strategy
* **LLM Timeouts & Fallbacks:** Primary LLM timeout at 8s; automatic retry with fallback provider if configured.
* **Tool Isolation:** Every tool call is sandboxed with `asyncio.wait_for`. If `FlightSearchTool` times out, the agent gracefully states flight details are temporarily offline and continues with weather/itinerary estimation.
* **Degraded Mode:** Mock providers activate seamlessly if third-party API credentials are not provided.

### 8.3 Logging & Observability
* Structured JSON logging (timestamp, level, conversation_id, tool_name, latency_ms, error_code).
* Redaction of sensitive user information (PII / tokens) in all logs.

---

## 9. Deployment Architecture

```mermaid
graph TB
    subgraph Internet["Public Internet"]
        Users["Web & Mobile Users"]
    end

    subgraph CDN["Edge & CDN"]
        VercelCloudflare["Static Web App (Vercel / Netlify / Cloudflare Pages)"]
    end

    subgraph AppServer["Application Server (Container / VPS / Cloud Run)"]
        Nginx["Reverse Proxy (TLS / WSS Termination)"]
        DockerFastAPI["FastAPI App (Uvicorn Async Workers)"]
    end

    subgraph DataServices["Managed Data Infrastructure"]
        PostgresInstance[("Managed PostgreSQL (Neon / Supabase / RDS)")]
        RedisInstance[("Managed Redis (Upstash / ElastiCache)")]
    end

    subgraph ExternalAPIs["Third-Party AI & Travel APIs"]
        OpenAIAPI["LLM APIs (OpenAI / Gemini / Anthropic)"]
        TravelAPIs["Travel Data APIs (Amadeus / OpenWeather / Mapbox)"]
    end

    Users -->|HTTPS / WSS| VercelCloudflare
    Users -->|API Requests & WebSockets| Nginx
    Nginx --> DockerFastAPI
    DockerFastAPI --> PostgresInstance
    DockerFastAPI --> RedisInstance
    DockerFastAPI --> OpenAIAPI
    DockerFastAPI --> TravelAPIs
```
