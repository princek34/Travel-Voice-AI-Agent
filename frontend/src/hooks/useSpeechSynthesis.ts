import { useCallback, useEffect, useRef } from "react";
import { useVoiceStore } from "../store/voiceStore";

let cachedVoices: SpeechSynthesisVoice[] = [];

if (typeof window !== "undefined" && "speechSynthesis" in window) {
  const load = () => {
    cachedVoices = window.speechSynthesis.getVoices();
  };
  load();
  window.speechSynthesis.onvoiceschanged = load;
}

export function useSpeechSynthesis() {
  const { voiceState, setVoiceState, isMuted, speechRate } = useVoiceStore();
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const isMutedRef = useRef(isMuted);
  const speechRateRef = useRef(speechRate);
  const voiceStateRef = useRef(voiceState);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    speechRateRef.current = speechRate;
  }, [speechRate]);

  useEffect(() => {
    voiceStateRef.current = voiceState;
  }, [voiceState]);

  const cancel = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
      if (voiceStateRef.current === "SPEAKING") {
        setVoiceState("IDLE");
      }
    }
  }, [setVoiceState]);

  const speak = useCallback(
    (text: string, onEnd?: () => void) => {
      if (isMutedRef.current || !text.trim()) {
        setVoiceState("IDLE");
        if (onEnd) onEnd();
        return;
      }

      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setVoiceState("IDLE");
        if (onEnd) onEnd();
        return;
      }

      try {
        // Cancel any ongoing speech before starting a new utterance (anti-fluctuation barge-in)
        window.speechSynthesis.cancel();

        // Clean spoken script: remove markdown asterisks, hashes, urls
        const cleanSpoken = text.replace(/[*#`_~>|]/g, "").trim();

        const utterance = new SpeechSynthesisUtterance(cleanSpoken);
        utterance.rate = speechRateRef.current || 1.0;
        utterance.pitch = 1.0;

        const currentVoices = cachedVoices.length > 0 ? cachedVoices : window.speechSynthesis.getVoices();

        // Select voice matching the chosen speech language (e.g. hi-IN, en-IN, en-US)
        const targetLang = (useVoiceStore.getState().speechLang || "en-IN").toLowerCase();
        const langPrefix = targetLang.split("-")[0];
        utterance.lang = useVoiceStore.getState().speechLang || "en-IN";

        const preferred =
          currentVoices.find(
            (v) =>
              v.lang.toLowerCase() === targetLang &&
              (v.name.includes("Natural") || v.name.includes("Google") || v.name.includes("Premium"))
          ) ||
          currentVoices.find((v) => v.lang.toLowerCase() === targetLang) ||
          currentVoices.find(
            (v) =>
              v.lang.toLowerCase().startsWith(langPrefix) &&
              (v.name.includes("Natural") || v.name.includes("Google") || v.name.includes("Samantha"))
          ) ||
          currentVoices.find((v) => v.lang.toLowerCase().startsWith("en")) ||
          currentVoices[0];

        if (preferred) {
          utterance.voice = preferred;
        }

        utterance.onstart = () => {
          setVoiceState("SPEAKING");
        };

        utterance.onend = () => {
          setVoiceState("IDLE");
          if (onEnd) onEnd();
        };

        utterance.onerror = (e) => {
          console.warn("Speech synthesis notice:", e);
          setVoiceState("IDLE");
          if (onEnd) onEnd();
        };

        utteranceRef.current = utterance;
        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.warn("Speech synthesis failed:", err);
        setVoiceState("IDLE");
        if (onEnd) onEnd();
      }
    },
    [setVoiceState]
  );

  return {
    speak,
    cancel,
    voices: cachedVoices,
  };
}
