export type WsMessageHandler = (data: any) => void;

export class WebSocketVoiceClient {
  private ws: WebSocket | null = null;
  private url: string;
  private handlers: Set<WsMessageHandler> = new Set();
  private reconnectTimer: any = null;
  private shouldReconnect = true;

  constructor(url?: string) {
    const envWsUrl = (import.meta as any).env?.VITE_WS_URL;
    const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const defaultHost = window.location.hostname === "localhost" ? "localhost:8000" : window.location.host;
    this.url = url || envWsUrl || `${wsProtocol}//${defaultHost}/ws/voice`;
  }

  connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    try {
      this.ws = new WebSocket(this.url);

      this.ws.onopen = () => {
        console.log("WebSocket connected to voice gateway.");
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
        console.warn("WebSocket voice connection closed.");
        if (this.shouldReconnect) {
          this.reconnectTimer = setTimeout(() => this.connect(), 2500);
        }
      };

      this.ws.onerror = (err) => {
        console.error("WebSocket connection error:", err);
      };
    } catch (e) {
      console.error("WebSocket initialization error:", e);
    }
  }

  subscribe(handler: WsMessageHandler) {
    this.handlers.add(handler);
    return () => {
      this.handlers.delete(handler);
    };
  }

  send(data: any) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    } else {
      console.warn("WebSocket not open, cannot send payload:", data);
    }
  }

  sendVoiceStart() {
    this.send({ type: "voice_start" });
  }

  sendVoiceChunk(text: string, conversationId?: string, tripId?: string) {
    this.send({
      type: "voice_chunk",
      text,
      conversation_id: conversationId,
      trip_id: tripId,
    });
  }

  sendTextMessage(text: string, conversationId?: string, tripId?: string) {
    this.send({
      type: "text_message",
      text,
      conversation_id: conversationId,
      trip_id: tripId,
    });
  }

  sendVoiceInterrupt() {
    this.send({ type: "voice_interrupt" });
  }

  disconnect() {
    this.shouldReconnect = false;
    if (this.ws) {
      this.ws.close();
    }
  }
}

// Global Singleton Client
export const wsClient = new WebSocketVoiceClient();
