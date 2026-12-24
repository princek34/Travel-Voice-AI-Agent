export interface Activity {
  id?: string;
  time_slot: "Morning" | "Afternoon" | "Evening" | "Night" | string;
  start_time?: string;
  title: string;
  description?: string;
  location_name?: string;
  latitude?: number;
  longitude?: number;
  duration_minutes?: number;
  estimated_cost?: number;
  category: "attraction" | "dining" | "cafe" | "transit" | "lodging" | "leisure" | string;
  is_indoor?: boolean;
  weather_suitable?: string;
  sort_order?: number;
  is_recently_modified?: boolean;
  image_url?: string;
  image_source?: string;
  image_attribution?: string;
  image_verified?: boolean;
  source_url?: string;
}

export interface DataSourceInfo {
  tool: string;
  source_name: string;
  source_url?: string;
  verification_status: "live_verified" | "reference_estimate" | "mock_sample" | "unavailable" | string;
  is_live: boolean;
  last_updated?: string;
}

export interface DayPlan {
  id?: string;
  day_number: number;
  date?: string;
  theme: string;
  weather_summary?: string;
  day_estimated_cost?: number;
  activities: Activity[];
}

export interface BudgetBreakdown {
  accommodation: number;
  flights_and_transit: number;
  dining_and_food: number;
  activities_and_tickets: number;
  emergency_buffer: number;
  total: number;
}

export interface Itinerary {
  id?: string;
  trip_id?: string;
  version: number;
  destination: string;
  total_days: number;
  currency: string;
  total_estimated_cost: number;
  budget_breakdown?: BudgetBreakdown;
  days: DayPlan[];
  notes?: string;
  last_modified_day?: number;
  image_url?: string;
  image_source?: string;
  image_attribution?: string;
  image_verified?: boolean;
  top_landmarks?: Array<{
    name: string;
    title?: string;
    tag?: string;
    image_url: string;
    source?: string;
    source_url?: string;
    attribution?: string;
    is_verified?: boolean;
  }>;
  verification_status?: "live_verified" | "mixed" | "reference_estimate" | string;
  data_sources?: DataSourceInfo[];
  last_updated?: string;
}
