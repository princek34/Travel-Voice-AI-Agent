import { create } from "zustand";
import { Trip, UserPreferences, UserProfile } from "../types/trip";
import { Itinerary } from "../types/itinerary";
import { getDestinationPhotoInfo } from "../utils/destinationImages";

interface TripStoreState {
  trips: Trip[];
  activeTripId: string | null;
  userProfile: UserProfile;
  preferences: UserPreferences;
  isSidebarOpen: boolean;
  isUserProfileModalOpen: boolean;
  isAuthModalOpen: boolean;
  isLoggedIn: boolean;

  setTrips: (trips: Trip[]) => void;
  addTrip: (trip: Trip) => void;
  saveItineraryToHistory: (itinerary: Itinerary, customTitle?: string) => Trip;
  deleteTrip: (tripId: string) => void;
  setActiveTripId: (id: string | null) => void;
  updateUserProfile: (profile: Partial<UserProfile>) => void;
  updatePreferences: (prefs: Partial<UserPreferences>) => void;
  toggleSidebar: () => void;
  setSidebarOpen: (isOpen: boolean) => void;
  setUserProfileModalOpen: (isOpen: boolean) => void;
  setAuthModalOpen: (isOpen: boolean) => void;
  setLoggedIn: (isLoggedIn: boolean) => void;
  logout: () => void;
}

const STORAGE_TRIPS_KEY = "travel_voice_saved_trips_v2";
const STORAGE_PROFILE_KEY = "travel_voice_user_profile_v2";

const DEFAULT_PROFILE: UserProfile = {
  name: "Prince Kumar",
  email: "prince@travelvoice.ai",
  home_city: "New Delhi",
  home_currency: "INR",
  travel_style: "balanced",
  avatar_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
  loyalty_tier: "Explorer Gold",
};

const DEFAULT_PAST_TRIPS: Trip[] = [
  {
    id: "trip-sample-1",
    title: "Sacred Kashi & Vishwanath Pilgrimage",
    destination: "Varanasi",
    duration_days: 3,
    traveler_count: 2,
    total_budget: 15000,
    currency: "INR",
    status: "completed",
    created_at: new Date(Date.now() - 15 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 15 * 86400000).toISOString(),
    thumbnail_url: "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=400&auto=format&fit=crop&q=80",
  },
  {
    id: "trip-sample-2",
    title: "Tokyo Neon Shrines & Culinary Tour",
    destination: "Tokyo",
    duration_days: 4,
    traveler_count: 2,
    total_budget: 1800,
    currency: "USD",
    status: "completed",
    created_at: new Date(Date.now() - 45 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 45 * 86400000).toISOString(),
    thumbnail_url: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=400&auto=format&fit=crop&q=80",
  },
  {
    id: "trip-sample-3",
    title: "Parisian Spring Bakeries & Museums",
    destination: "Paris",
    duration_days: 4,
    traveler_count: 2,
    total_budget: 2100,
    currency: "EUR",
    status: "completed",
    created_at: new Date(Date.now() - 90 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 90 * 86400000).toISOString(),
    thumbnail_url: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=400&auto=format&fit=crop&q=80",
  },
];

// Helper to load from LocalStorage
function loadInitialTrips(): Trip[] {
  try {
    const raw = localStorage.getItem(STORAGE_TRIPS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.warn("Failed to parse stored trips:", e);
  }
  return DEFAULT_PAST_TRIPS;
}

function loadInitialProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(STORAGE_PROFILE_KEY);
    if (raw) {
      return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
    }
  } catch (e) {
    console.warn("Failed to parse stored profile:", e);
  }
  return DEFAULT_PROFILE;
}

export const useTripStore = create<TripStoreState>((set, get) => ({
  trips: loadInitialTrips(),
  activeTripId: null,
  userProfile: loadInitialProfile(),
  preferences: {
    home_currency: "INR",
    default_origin: "New Delhi",
    travel_style: "balanced",
    dietary_restrictions: [],
  },
  isSidebarOpen: typeof window !== "undefined" ? window.innerWidth >= 1024 : false,
  isUserProfileModalOpen: false,
  isAuthModalOpen: false,
  isLoggedIn: true,

  setTrips: (trips) => {
    try {
      localStorage.setItem(STORAGE_TRIPS_KEY, JSON.stringify(trips));
    } catch {}
    set({ trips });
  },

  addTrip: (trip) =>
    set((state) => {
      const updated = [trip, ...state.trips.filter((t) => t.id !== trip.id)];
      try {
        localStorage.setItem(STORAGE_TRIPS_KEY, JSON.stringify(updated));
      } catch {}
      return { trips: updated, activeTripId: trip.id };
    }),

  saveItineraryToHistory: (itinerary, customTitle) => {
    const photo = getDestinationPhotoInfo(itinerary.destination);
    const newTrip: Trip = {
      id: itinerary.trip_id || `trip-${Date.now()}`,
      title: customTitle || `${itinerary.destination} ${itinerary.total_days}-Day Exploration`,
      destination: itinerary.destination,
      duration_days: itinerary.total_days,
      traveler_count: 1,
      total_budget: itinerary.total_estimated_cost,
      currency: itinerary.currency,
      status: "planning",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      thumbnail_url: photo.image,
      active_itinerary: itinerary,
    };

    const currentTrips = get().trips;
    const destKey = (itinerary.destination || "").trim().toLowerCase();
    const updated = [
      newTrip,
      ...currentTrips.filter(
        (t) => t.id !== newTrip.id && (t.destination || "").trim().toLowerCase() !== destKey
      ),
    ];
    try {
      localStorage.setItem(STORAGE_TRIPS_KEY, JSON.stringify(updated));
    } catch {}
    set({ trips: updated, activeTripId: newTrip.id });
    return newTrip;
  },

  deleteTrip: (tripId) =>
    set((state) => {
      const updated = state.trips.filter((t) => t.id !== tripId);
      try {
        localStorage.setItem(STORAGE_TRIPS_KEY, JSON.stringify(updated));
      } catch {}
      return {
        trips: updated,
        activeTripId: state.activeTripId === tripId ? null : state.activeTripId,
      };
    }),

  setActiveTripId: (activeTripId) => set({ activeTripId }),

  updateUserProfile: (profile) =>
    set((state) => {
      const updated = { ...state.userProfile, ...profile };
      try {
        localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(updated));
      } catch {}
      return { userProfile: updated, isLoggedIn: true };
    }),

  updatePreferences: (prefs) =>
    set((state) => ({
      preferences: { ...state.preferences, ...prefs },
    })),

  toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
  setSidebarOpen: (isSidebarOpen) => set({ isSidebarOpen }),
  setUserProfileModalOpen: (isUserProfileModalOpen) => set({ isUserProfileModalOpen }),
  setAuthModalOpen: (isAuthModalOpen) => set({ isAuthModalOpen }),
  setLoggedIn: (isLoggedIn) => set({ isLoggedIn }),
  logout: () => {
    set({
      isLoggedIn: false,
      userProfile: {
        name: "Guest Traveler",
        email: "guest@travelvoice.ai",
        home_city: "New Delhi",
        home_currency: "INR",
        travel_style: "balanced",
        avatar_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
        loyalty_tier: "Guest",
      },
    });
  },
}));
