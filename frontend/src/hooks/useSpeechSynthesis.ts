import { useCallback, useEffect, useRef, useState } from "react";
import { useVoiceStore } from "../store/voiceStore";

export function useSpeechSynthesis() {
  const { voiceState, setVoiceState, isMuted, speechRate } = useVoiceStore();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices();
      setVoices(available);
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, []);

  const cancel = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      if (voiceState === "SPEAKING") {
        setVoiceState("IDLE");
      }
    }
  }, [voiceState, setVoiceState]);

  const speak = useCallback(
    (text: string, onEnd?: () => void) => {
      if (isMuted || !text.trim()) {
        setVoiceState("IDLE");
        if (onEnd) onEnd();
        return;
      }

      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setVoiceState("IDLE");
        if (onEnd) onEnd();
        return;
      }

      // Cancel any ongoing speech before starting a new utterance (anti-fluctuation barge-in)
      window.speechSynthesis.cancel();

      // Clean spoken script: remove markdown asterisks, hashes, urls
      const cleanSpoken = text.replace(/[*#`_~>|]/g, "").trim();

      const utterance = new SpeechSynthesisUtterance(cleanSpoken);
      utterance.rate = speechRate || 1.0;
      utterance.pitch = 1.0;

      // Select natural English voice if available (e.g. Google, Samantha, Daniel, Natural)
      const preferred = voices.find(
        (v) =>
          v.lang.startsWith("en") &&
          (v.name.includes("Natural") ||
            v.name.includes("Google") ||
            v.name.includes("Samantha") ||
            v.name.includes("Daniel") ||
            v.name.includes("Premium"))
      ) || voices.find((v) => v.lang.startsWith("en")) || voices[0];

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
    },
    [voices, isMuted, speechRate, setVoiceState]
  );

  return {
    speak,
    cancel,
    voices,
  };
}
