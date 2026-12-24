import { create } from "zustand";
import { VoiceState } from "../types/voice";

export type SpeechLang = "en-IN" | "hi-IN" | "en-US";

const SPEECH_LANG_STORAGE_KEY = "voyager_speech_lang";
const SPEECH_LANG_ORDER: SpeechLang[] = ["en-IN", "hi-IN", "en-US"];

function loadInitialSpeechLang(): SpeechLang {
  if (typeof window === "undefined") return "en-IN";
  const saved = window.localStorage.getItem(SPEECH_LANG_STORAGE_KEY);
  if (saved === "en-IN" || saved === "hi-IN" || saved === "en-US") return saved;
  return "en-IN";
}

interface VoiceStoreState {
  voiceState: VoiceState;
  interimTranscript: string;
  audioVolume: number; // 0.0 to 1.0 for real-time amplitude animation
  isMuted: boolean;
  speechRate: number;
  speechLang: SpeechLang;
  errorMessage: string | null;
  gatewayStatus: "connected" | "connecting" | "disconnected";

  setVoiceState: (state: VoiceState) => void;
  setInterimTranscript: (text: string) => void;
  setAudioVolume: (volume: number) => void;
  toggleMute: () => void;
  setSpeechRate: (rate: number) => void;
  setSpeechLang: (lang: SpeechLang) => void;
  cycleSpeechLang: () => void;
  setErrorMessage: (msg: string | null) => void;
  setGatewayStatus: (status: "connected" | "connecting" | "disconnected") => void;
  resetVoice: () => void;
}

export const useVoiceStore = create<VoiceStoreState>((set) => ({
  voiceState: "IDLE",
  interimTranscript: "",
  audioVolume: 0.0,
  isMuted: false,
  speechRate: 1.0,
  speechLang: loadInitialSpeechLang(),
  errorMessage: null,
  gatewayStatus: "disconnected",

  setVoiceState: (voiceState) =>
    set((state) => ({
      voiceState,
      errorMessage: voiceState === "ERROR" ? state.errorMessage : null,
    })),
  setInterimTranscript: (interimTranscript) => set({ interimTranscript }),
  setAudioVolume: (audioVolume) => set({ audioVolume }),
  toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),
  setSpeechRate: (speechRate) => set({ speechRate }),
  setSpeechLang: (speechLang) => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(SPEECH_LANG_STORAGE_KEY, speechLang);
      } catch {}
    }
    set({ speechLang });
  },
  cycleSpeechLang: () =>
    set((state) => {
      const idx = SPEECH_LANG_ORDER.indexOf(state.speechLang);
      const next = SPEECH_LANG_ORDER[(idx + 1) % SPEECH_LANG_ORDER.length];
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(SPEECH_LANG_STORAGE_KEY, next);
        } catch {}
      }
      return { speechLang: next };
    }),
  setErrorMessage: (errorMessage) =>
    set({ errorMessage, voiceState: errorMessage ? "ERROR" : "IDLE" }),
  setGatewayStatus: (gatewayStatus) => set({ gatewayStatus }),
  resetVoice: () => set({ voiceState: "IDLE", interimTranscript: "", audioVolume: 0.0, errorMessage: null, gatewayStatus: "disconnected" }),
}));
