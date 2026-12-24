import { useCallback, useEffect, useRef } from "react";
import { useVoiceStore } from "../store/voiceStore";

interface UseVoiceRecorderProps {
  onTranscriptComplete: (finalTranscript: string) => void;
  onSpeechStart?: () => void;
}

function getSpeechRecognitionCtor(): any {
  if (typeof window === "undefined") return null;
  return (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;
}

function mapRecognitionError(errorCode: string): string | null {
  switch (errorCode) {
    case "not-allowed":
    case "service-not-allowed":
      return "Mic permission blocked — allow microphone access in browser settings.";
    case "audio-capture":
      return "No microphone found or another app is using the mic.";
    case "network":
      return "Voice recognition needs internet connection. Please retry.";
    case "no-speech":
      return "Didn't hear speech — tap mic and speak clearly.";
    case "language-not-supported":
      return "Selected speech language not supported — switched to English.";
    case "aborted":
      return null;
    default:
      return `Voice error (${errorCode}). Tap mic to retry.`;
  }
}

export function useVoiceRecorder({ onTranscriptComplete, onSpeechStart }: UseVoiceRecorderProps) {
  const {
    voiceState,
    speechLang,
    setVoiceState,
    setInterimTranscript,
    setAudioVolume,
    setErrorMessage,
    setSpeechLang,
  } = useVoiceStore();

  const recognitionRef = useRef<any>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const errorClearTimerRef = useRef<number | null>(null);
  const capturedTranscriptRef = useRef<string>("");
  const didSubmitRef = useRef<boolean>(false);
  const isActiveRef = useRef<boolean>(false);
  const triedFallbackLangRef = useRef<boolean>(false);

  const onSpeechStartRef = useRef(onSpeechStart);
  const onTranscriptCompleteRef = useRef(onTranscriptComplete);
  const voiceStateRef = useRef(voiceState);
  const speechLangRef = useRef(speechLang);

  useEffect(() => {
    onSpeechStartRef.current = onSpeechStart;
  }, [onSpeechStart]);

  useEffect(() => {
    onTranscriptCompleteRef.current = onTranscriptComplete;
  }, [onTranscriptComplete]);

  useEffect(() => {
    voiceStateRef.current = voiceState;
  }, [voiceState]);

  useEffect(() => {
    speechLangRef.current = speechLang;
  }, [speechLang]);

  const stopPulse = useCallback(() => {
    if (pulseTimerRef.current !== null) {
      window.clearInterval(pulseTimerRef.current);
      pulseTimerRef.current = null;
    }
    setAudioVolume(0.0);
  }, [setAudioVolume]);

  // Lightweight visual volume pulse without opening a competing getUserMedia stream.
  // Opening getUserMedia alongside SpeechRecognition locks the mic on Android Chrome/PWA.
  const startPulse = useCallback(() => {
    stopPulse();
    let phase = 0;
    pulseTimerRef.current = window.setInterval(() => {
      phase += 0.45;
      const base = capturedTranscriptRef.current ? 0.55 : 0.28;
      const wave = Math.abs(Math.sin(phase)) * 0.35;
      setAudioVolume(Math.min(1.0, base + wave));
    }, 90);
  }, [setAudioVolume, stopPulse]);

  const showTransientError = useCallback(
    (msg: string) => {
      if (errorClearTimerRef.current !== null) {
        window.clearTimeout(errorClearTimerRef.current);
      }
      setErrorMessage(msg);
      errorClearTimerRef.current = window.setTimeout(() => {
        if (useVoiceStore.getState().voiceState === "ERROR") {
          setErrorMessage(null);
        }
      }, 5000);
    },
    [setErrorMessage]
  );

  const submitCapturedTranscript = useCallback(() => {
    if (didSubmitRef.current) return;
    const text = capturedTranscriptRef.current.trim();
    if (!text) return;

    didSubmitRef.current = true;
    capturedTranscriptRef.current = "";
    setInterimTranscript("");
    setVoiceState("PROCESSING");
    onTranscriptCompleteRef.current?.(text);
  }, [setInterimTranscript, setVoiceState]);

  // Initialize Web Speech Recognition once (callbacks & language read via refs)
  useEffect(() => {
    const SpeechRecognition = getSpeechRecognitionCtor();
    if (!SpeechRecognition) {
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.lang = speechLangRef.current || "en-IN";

    recognition.onstart = () => {
      isActiveRef.current = true;
      setErrorMessage(null);
      setVoiceState("LISTENING");
      startPulse();
      onSpeechStartRef.current?.();
    };

    recognition.onspeechstart = () => {
      setAudioVolume(0.7);
    };

    recognition.onresult = (event: any) => {
      let fullFinal = "";
      let fullInterim = "";

      // Rebuild from index 0 so earlier finalized words are never dropped on mobile
      for (let i = 0; i < event.results.length; ++i) {
        const result = event.results[i];
        const piece = result?.[0]?.transcript || "";
        if (result.isFinal) {
          fullFinal += piece;
        } else {
          fullInterim += piece;
        }
      }

      const combined = `${fullFinal} ${fullInterim}`.replace(/\s+/g, " ").trim();
      if (combined) {
        capturedTranscriptRef.current = combined;
        setInterimTranscript(combined);
        setAudioVolume(0.8);
      }

      const lastResult = event.results[event.results.length - 1];
      if (lastResult?.isFinal && fullFinal.trim()) {
        capturedTranscriptRef.current = fullFinal.trim();
        submitCapturedTranscript();
      }
    };

    recognition.onerror = (event: any) => {
      const code = String(event?.error || "unknown");

      if (code === "language-not-supported" && !triedFallbackLangRef.current) {
        triedFallbackLangRef.current = true;
        setSpeechLang("en-US");
        showTransientError("Language not supported on this device — switched to EN-US.");
        return;
      }

      // If user already spoke something before error/timeout, submit it instead of failing!
      if (capturedTranscriptRef.current.trim() && (code === "no-speech" || code === "aborted")) {
        submitCapturedTranscript();
        return;
      }

      const friendly = mapRecognitionError(code);
      isActiveRef.current = false;
      stopPulse();
      setInterimTranscript("");

      if (friendly) {
        showTransientError(friendly);
      } else if (voiceStateRef.current === "LISTENING") {
        setVoiceState("IDLE");
      }
    };

    recognition.onend = () => {
      isActiveRef.current = false;
      stopPulse();

      // Critical Android Chrome fix: submit captured interim transcript if onend fired before isFinal
      if (!didSubmitRef.current && capturedTranscriptRef.current.trim()) {
        submitCapturedTranscript();
        return;
      }

      setInterimTranscript("");
      if (voiceStateRef.current === "LISTENING") {
        setVoiceState("IDLE");
      }
    };

    recognitionRef.current = recognition;

    return () => {
      if (errorClearTimerRef.current !== null) {
        window.clearTimeout(errorClearTimerRef.current);
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }
      isActiveRef.current = false;
      stopPulse();
    };
  }, [
    setAudioVolume,
    setErrorMessage,
    setInterimTranscript,
    setSpeechLang,
    setVoiceState,
    showTransientError,
    startPulse,
    stopPulse,
    submitCapturedTranscript,
  ]);

  const startListening = useCallback(() => {
    if (typeof window === "undefined") return;

    if (!window.isSecureContext) {
      showTransientError("Mic requires HTTPS (or localhost). Open the https:// link in Chrome.");
      return;
    }

    const recognition = recognitionRef.current;
    if (!recognition) {
      showTransientError(
        "Voice input is not supported in this browser. Open in Google Chrome (Android) or Safari (iOS)."
      );
      return;
    }

    // Reset previous attempt state synchronously before calling start() inside the tap gesture
    capturedTranscriptRef.current = "";
    didSubmitRef.current = false;
    triedFallbackLangRef.current = false;
    setInterimTranscript("");
    setErrorMessage(null);
    if (errorClearTimerRef.current !== null) {
      window.clearTimeout(errorClearTimerRef.current);
    }

    recognition.lang = speechLangRef.current || "en-IN";

    try {
      // Must be called synchronously inside user click/tap (no await getUserMedia before start!)
      recognition.start();
    } catch (err: any) {
      if (err?.name === "InvalidStateError") {
        try {
          recognition.stop();
        } catch {}
        window.setTimeout(() => {
          try {
            recognition.lang = speechLangRef.current || "en-IN";
            recognition.start();
          } catch {
            showTransientError("Microphone busy — please tap mic again.");
          }
        }, 250);
      } else {
        showTransientError("Could not start microphone. Check browser mic permissions.");
      }
    }
  }, [setErrorMessage, setInterimTranscript, showTransientError]);

  const stopListening = useCallback(() => {
    const recognition = recognitionRef.current;
    stopPulse();
    if (recognition && isActiveRef.current) {
      try {
        // Use stop() (not abort()) so browser flushes the final recognized phrase
        recognition.stop();
      } catch {
        submitCapturedTranscript();
      }
    } else if (capturedTranscriptRef.current.trim()) {
      submitCapturedTranscript();
    } else if (voiceStateRef.current === "LISTENING") {
      setVoiceState("IDLE");
    }
  }, [setVoiceState, stopPulse, submitCapturedTranscript]);

  return {
    startListening,
    stopListening,
    isSupported: !!getSpeechRecognitionCtor(),
  };
}
