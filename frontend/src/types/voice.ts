export type VoiceState = "IDLE" | "LISTENING" | "PROCESSING" | "SPEAKING" | "ERROR";

export interface VoiceStatePayload {
  state: VoiceState;
  transcript?: string;
  isInterrupted?: boolean;
  errorMessage?: string;
  audioVolume?: number; // 0.0 to 1.0
}
