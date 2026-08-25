import { ChatTurnRequest, ChatTurnResponse } from "../types/chat";
import { Trip } from "../types/trip";
import { Itinerary } from "../types/itinerary";

const API_BASE = ((import.meta as any).env?.VITE_API_URL as string) || "http://localhost:8000/api/v1";

export class ApiService {
  static async sendChatMessage(payload: ChatTurnRequest): Promise<ChatTurnResponse> {
    const res = await fetch(`${API_BASE}/chat/message`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.detail || `Server error ${res.status}`);
    }
    return res.json();
  }

  static async listTrips(): Promise<Trip[]> {
    const res = await fetch(`${API_BASE}/trips`);
    if (!res.ok) return [];
    return res.json();
  }

  static async getTrip(tripId: string): Promise<Trip> {
    const res = await fetch(`${API_BASE}/trips/${tripId}`);
    if (!res.ok) throw new Error("Failed to fetch trip");
    return res.json();
  }

  static async getActiveItinerary(tripId: string): Promise<Itinerary> {
    const res = await fetch(`${API_BASE}/itineraries/trip/${tripId}`);
    if (!res.ok) throw new Error("Failed to fetch itinerary");
    return res.json();
  }

  static async exportItineraryMarkdown(tripId: string): Promise<string> {
    const res = await fetch(`${API_BASE}/itineraries/trip/${tripId}/export?format=markdown`, {
      method: "POST",
    });
    if (!res.ok) throw new Error("Failed to export markdown");
    return res.text();
  }
}
