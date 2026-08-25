import { Itinerary } from "./itinerary";

export interface Trip {
  id: string;
  user_id?: string;
  title: string;
  destination: string;
  origin?: string;
  start_date?: string;
  end_date?: string;
  traveler_count: number;
  total_budget?: number;
  currency: string;
  status: "planning" | "confirmed" | "completed" | "archived";
  created_at: string;
  updated_at: string;
  active_itinerary?: Itinerary;
}

export interface UserPreferences {
  home_currency: string;
  default_origin: string;
  travel_style: "relaxed" | "balanced" | "fast_paced";
  dietary_restrictions: string[];
}
