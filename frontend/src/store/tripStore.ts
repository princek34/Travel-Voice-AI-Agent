import { create } from "zustand";
import { Trip, UserPreferences } from "../types/trip";

interface TripStoreState {
  trips: Trip[];
  activeTripId: string | null;
  preferences: UserPreferences;
  isSidebarOpen: boolean;

  setTrips: (trips: Trip[]) => void;
  addTrip: (trip: Trip) => void;
  setActiveTripId: (id: string | null) => void;
  updatePreferences: (prefs: Partial<UserPreferences>) => void;
  toggleSidebar: () => void;
  setSidebarOpen: (isOpen: boolean) => void;
}

export const useTripStore = create<TripStoreState>((set) => ({
  trips: [],
  activeTripId: null,
  preferences: {
    home_currency: "USD",
    default_origin: "NYC",
    travel_style: "balanced",
    dietary_restrictions: [],
  },
  isSidebarOpen: true,

  setTrips: (trips) => set({ trips }),
  addTrip: (trip) => set((state) => ({
    trips: [trip, ...state.trips.filter((t) => t.id !== trip.id)],
    activeTripId: trip.id,
  })),
  setActiveTripId: (activeTripId) => set({ activeTripId }),
  updatePreferences: (prefs) => set((state) => ({
    preferences: { ...state.preferences, ...prefs },
  })),
  toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
  setSidebarOpen: (isSidebarOpen) => set({ isSidebarOpen }),
}));
