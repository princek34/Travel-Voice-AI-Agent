import { useCallback, useEffect, useRef } from "react";
import { useVoiceStore } from "../store/voiceStore";

interface UseVoiceRecorderProps {
  onTranscriptComplete: (finalTranscript: string) => void;
  onSpeechStart?: () => void;
}

export function useVoiceRecorder({ onTranscriptComplete, onSpeechStart }: UseVoiceRecorderProps) {
  const { voiceState, setVoiceState, setInterimTranscript, setAudioVolume, setErrorMessage } = useVoiceStore();

  const recognitionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const onSpeechStartRef = useRef(onSpeechStart);
  const onTranscriptCompleteRef = useRef(onTranscriptComplete);
  const voiceStateRef = useRef(voiceState);

  useEffect(() => {
    onSpeechStartRef.current = onSpeechStart;
  }, [onSpeechStart]);

  useEffect(() => {
    onTranscriptCompleteRef.current = onTranscriptComplete;
  }, [onTranscriptComplete]);

  useEffect(() => {
    voiceStateRef.current = voiceState;
  }, [voiceState]);

  const stopAudioMonitoring = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    setAudioVolume(0.0);
  }, [setAudioVolume]);

  const startAudioMonitoring = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioContextClass();
      audioContextRef.current = audioCtx;

      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      analyserRef.current = analyser;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateVolume = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);

        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const avg = sum / dataArray.length;
        const normalized = Math.min(1.0, avg / 80.0);
        setAudioVolume(normalized);

        animationFrameRef.current = requestAnimationFrame(updateVolume);
      };

      updateVolume();
    } catch (e) {
      console.warn("Could not start audio analyser stream:", e);
    }
  }, [setAudioVolume]);

  // Initialize Web Speech Recognition once
  useEffect(() => {
    if (typeof window === "undefined") return;

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.warn("Web SpeechRecognition API not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onstart = () => {
      setVoiceState("LISTENING");
      if (onSpeechStartRef.current) onSpeechStartRef.current();
    };

    recognition.onresult = (event: any) => {
      let interim = "";
      let final = "";

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          final += event.results[i][0].transcript;
        } else {
          interim += event.results[i][0].transcript;
        }
      }

      if (interim) {
        setInterimTranscript(interim);
      }

      if (final) {
        setInterimTranscript("");
        setVoiceState("PROCESSING");
        if (onTranscriptCompleteRef.current) {
          onTranscriptCompleteRef.current(final.trim());
        }
      }
    };

    recognition.onerror = (event: any) => {
      if (event.error !== "no-speech" && event.error !== "aborted") {
        console.warn("Speech recognition error:", event.error);
        setErrorMessage(`Microphone error: ${event.error}`);
      } else {
        if (voiceStateRef.current === "LISTENING") {
          setVoiceState("IDLE");
        }
      }
    };

    recognition.onend = () => {
      stopAudioMonitoring();
      if (voiceStateRef.current === "LISTENING") {
        setVoiceState("IDLE");
      }
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }
      stopAudioMonitoring();
    };
  }, [setErrorMessage, setInterimTranscript, setVoiceState, stopAudioMonitoring]);

  const startListening = useCallback(async () => {
    if (recognitionRef.current) {
      try {
        await startAudioMonitoring();
        recognitionRef.current.start();
      } catch (err) {
        console.warn("Recognition start failed or already active:", err);
      }
    }
  }, [startAudioMonitoring]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }
    stopAudioMonitoring();
  }, [stopAudioMonitoring]);

  return {
    startListening,
    stopListening,
    isSupported: typeof window !== "undefined" && ("SpeechRecognition" in window || "webkitSpeechRecognition" in window),
  };
}
