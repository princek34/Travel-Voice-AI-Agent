import { Itinerary } from "./itinerary";

export interface Trip {
  id: string;
  user_id?: string;
  title: string;
  destination: string;
  origin?: string;
  start_date?: string;
  end_date?: string;
  duration_days?: number;
  traveler_count: number;
  total_budget?: number;
  currency: string;
  status: "planning" | "confirmed" | "completed" | "archived";
  created_at: string;
  updated_at: string;
  thumbnail_url?: string;
  active_itinerary?: Itinerary;
}

export interface UserProfile {
  name: string;
  email: string;
  avatar_url?: string;
  home_city: string;
  home_currency: string;
  travel_style: "relaxed" | "balanced" | "fast_paced" | "budget" | "luxury";
  dietary_preferences?: string[];
  loyalty_tier?: string;
}

export interface UserPreferences {
  home_currency: string;
  default_origin: string;
  travel_style: "relaxed" | "balanced" | "fast_paced";
  dietary_restrictions: string[];
}
