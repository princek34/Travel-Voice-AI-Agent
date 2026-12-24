# Single-service production Dockerfile for FREE 1-link Demo App hosting (Render / Railway / Fly / Docker)
# Builds React PWA + FastAPI backend into ONE container so WebSocket, REST, and UI share one HTTPS link.

# Stage 1: Build Frontend PWA
FROM node:20-alpine AS frontend-builder
WORKDIR /frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
# Force relative API/WS paths so the deployed app talks to its own HTTPS origin automatically
ENV VITE_API_BASE_URL=/api/v1
ENV VITE_WS_BASE_URL=
RUN npm run build

# Stage 2: Build Python Dependencies
FROM python:3.11-slim AS backend-builder
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends build-essential \
    && rm -rf /var/lib/apt/lists/*
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir --prefix=/install -r requirements.txt

# Stage 3: Final Single-Link Runtime Image
FROM python:3.11-slim AS runner
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --create-home --shell /bin/bash appuser

COPY --from=backend-builder /install /usr/local
COPY backend /app/backend
COPY --from=frontend-builder /frontend/dist /app/frontend/dist

RUN mkdir -p /app/.cache && chown -R appuser:appuser /app
USER appuser

ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONPATH=/app
ENV PORT=8000
ENV APP_ENV=production
ENV DEBUG=false
ENV PREFER_LIVE_FREE_APIS=true
ENV DATABASE_URL=sqlite+aiosqlite:///./travel_voice.db

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD sh -c 'curl -f http://localhost:${PORT:-8000}/api/v1/health || exit 1'

CMD ["sh", "-c", "uvicorn backend.app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
