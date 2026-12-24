export type WsMessageHandler = (data: any) => void;
export type WsStatus = "connected" | "connecting" | "disconnected";
export type WsStatusHandler = (status: WsStatus) => void;

export class WebSocketVoiceClient {
  private ws: WebSocket | null = null;
  private url: string;
  private handlers: Set<WsMessageHandler> = new Set();
  private statusHandlers: Set<WsStatusHandler> = new Set();
  private reconnectTimer: any = null;
  private shouldReconnect = true;
  private currentStatus: WsStatus = "disconnected";

  constructor(url?: string) {
    const env = (import.meta as any).env || {};
    const rawEnvWsUrl = (env.VITE_WS_BASE_URL || env.VITE_WS_URL) as string | undefined;
    const normalizedEnvWsUrl = rawEnvWsUrl
      ? rawEnvWsUrl.replace(/\/+$/, "").endsWith("/voice")
        ? rawEnvWsUrl.replace(/\/+$/, "")
        : `${rawEnvWsUrl.replace(/\/+$/, "")}/voice`
      : undefined;
    const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    // Default to the current window host (which routes via Vite/Nginx proxy to backend) or explicit env
    this.url = url || normalizedEnvWsUrl || `${wsProtocol}//${window.location.host}/ws/voice`;
  }

  public getStatus(): WsStatus {
    return this.currentStatus;
  }

  public isOpen(): boolean {
    return !!this.ws && this.ws.readyState === WebSocket.OPEN;
  }

  private setStatus(status: WsStatus) {
    this.currentStatus = status;
    this.statusHandlers.forEach((handler) => {
      try {
        handler(status);
      } catch (err) {
        console.error("Error in status handler:", err);
      }
    });
  }

  onStatusChange(handler: WsStatusHandler) {
    this.statusHandlers.add(handler);
    handler(this.currentStatus);
    return () => {
      this.statusHandlers.delete(handler);
    };
  }

  connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.setStatus("connecting");

    try {
      this.ws = new WebSocket(this.url);

      this.ws.onopen = () => {
        console.log("WebSocket connected to voice gateway at:", this.url);
        this.setStatus("connected");
        if (this.reconnectTimer) {
          clearTimeout(this.reconnectTimer);
          this.reconnectTimer = null;
        }
      };

      this.ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          this.handlers.forEach((handler) => handler(payload));
        } catch (e) {
          console.error("Failed to parse WS JSON message:", e);
        }
      };

      this.ws.onclose = () => {
        this.setStatus("disconnected");
        console.warn("WebSocket voice connection closed.");
        if (this.shouldReconnect) {
          this.reconnectTimer = setTimeout(() => this.connect(), 2500);
        }
      };

      this.ws.onerror = (err) => {
        this.setStatus("disconnected");
        console.warn("WebSocket connection error, falling back to HTTP REST if needed:", err);
      };
    } catch (e) {
      this.setStatus("disconnected");
      console.error("WebSocket initialization error:", e);
    }
  }

  subscribe(handler: WsMessageHandler) {
    this.handlers.add(handler);
    return () => {
      this.handlers.delete(handler);
    };
  }

  send(data: any): boolean {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
      return true;
    } else {
      console.warn("WebSocket not open, cannot send payload:", data);
      return false;
    }
  }

  sendVoiceStart(): boolean {
    return this.send({ type: "voice_start" });
  }

  sendVoiceChunk(text: string, conversationId?: string, tripId?: string): boolean {
    return this.send({
      type: "voice_chunk",
      text,
      conversation_id: conversationId,
      trip_id: tripId,
    });
  }

  sendTextMessage(text: string, conversationId?: string, tripId?: string): boolean {
    return this.send({
      type: "text_message",
      text,
      conversation_id: conversationId,
      trip_id: tripId,
    });
  }

  sendVoiceInterrupt(): boolean {
    return this.send({ type: "voice_interrupt" });
  }

  disconnect() {
    this.shouldReconnect = false;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.setStatus("disconnected");
  }
}

// Global Singleton Client
export const wsClient = new WebSocketVoiceClient();
