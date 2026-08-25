import { create } from "zustand";
import { Itinerary } from "../types/itinerary";

interface ItineraryStoreState {
  itinerary: Itinerary | null;
  activeDay: number;
  highlightedActivityId: string | null;
  historyVersions: Itinerary[];
  isExportModalOpen: boolean;

  setItinerary: (itinerary: Itinerary) => void;
  setActiveDay: (day: number) => void;
  setHighlightedActivity: (id: string | null) => void;
  openExportModal: () => void;
  closeExportModal: () => void;
  clearItinerary: () => void;
}

export const useItineraryStore = create<ItineraryStoreState>((set) => ({
  itinerary: null,
  activeDay: 1,
  highlightedActivityId: null,
  historyVersions: [],
  isExportModalOpen: false,

  setItinerary: (itinerary) => set((state) => ({
    itinerary,
    activeDay: itinerary.last_modified_day || state.activeDay || 1,
    historyVersions: [...state.historyVersions, itinerary],
  })),
  setActiveDay: (activeDay) => set({ activeDay }),
  setHighlightedActivity: (highlightedActivityId) => set({ highlightedActivityId }),
  openExportModal: () => set({ isExportModalOpen: true }),
  closeExportModal: () => set({ isExportModalOpen: false }),
  clearItinerary: () => set({ itinerary: null, activeDay: 1, historyVersions: [] }),
}));
