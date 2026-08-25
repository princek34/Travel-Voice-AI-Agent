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
        if (voiceStateRef.current === "SPEAKING") setVoiceState("IDLE");
        if (onEnd) onEnd();
        return;
      }

      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        if (voiceStateRef.current === "SPEAKING") setVoiceState("IDLE");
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

        // Select natural English voice if available (e.g. Google, Samantha, Daniel, Natural)
        const preferred = currentVoices.find(
          (v) =>
            v.lang.startsWith("en") &&
            (v.name.includes("Natural") ||
              v.name.includes("Google") ||
              v.name.includes("Samantha") ||
              v.name.includes("Daniel") ||
              v.name.includes("Premium"))
        ) || currentVoices.find((v) => v.lang.startsWith("en")) || currentVoices[0];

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
