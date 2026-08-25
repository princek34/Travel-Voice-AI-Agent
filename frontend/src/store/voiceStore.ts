import { create } from "zustand";
import { VoiceState } from "../types/voice";

interface VoiceStoreState {
  voiceState: VoiceState;
  interimTranscript: string;
  audioVolume: number; // 0.0 to 1.0 for real-time amplitude animation
  isMuted: boolean;
  speechRate: number;
  errorMessage: string | null;

  setVoiceState: (state: VoiceState) => void;
  setInterimTranscript: (text: string) => void;
  setAudioVolume: (volume: number) => void;
  toggleMute: () => void;
  setSpeechRate: (rate: number) => void;
  setErrorMessage: (msg: string | null) => void;
  resetVoice: () => void;
}

export const useVoiceStore = create<VoiceStoreState>((set) => ({
  voiceState: "IDLE",
  interimTranscript: "",
  audioVolume: 0.0,
  isMuted: false,
  speechRate: 1.0,
  errorMessage: null,

  setVoiceState: (voiceState) => set({ voiceState, errorMessage: voiceState === "ERROR" ? undefined : null }),
  setInterimTranscript: (interimTranscript) => set({ interimTranscript }),
  setAudioVolume: (audioVolume) => set({ audioVolume }),
  toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),
  setSpeechRate: (speechRate) => set({ speechRate }),
  setErrorMessage: (errorMessage) => set({ errorMessage, voiceState: "ERROR" }),
  resetVoice: () => set({ voiceState: "IDLE", interimTranscript: "", audioVolume: 0.0, errorMessage: null }),
}));
