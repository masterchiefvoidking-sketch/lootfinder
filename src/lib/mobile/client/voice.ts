import type { VoiceCaptureMeta } from "../types";

export function isMediaRecorderSupported(): boolean {
  return typeof MediaRecorder !== "undefined";
}

export function isSpeechRecognitionSupported(): boolean {
  return typeof window !== "undefined" && ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);
}

export function buildVoiceMeta(durationMs: number, mimeType: string, transcript?: string): VoiceCaptureMeta {
  return {
    durationMs,
    mimeType,
    transcript,
    audioRef: `voice-${Date.now()}`,
  };
}

/** Transcribe using Web Speech API when available — preserves original audio separately. */
export function transcribeFromSpeechRecognition(): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!isSpeechRecognitionSupported()) {
      reject(new Error("Speech recognition not supported"));
      return;
    }
    const W = window as Window & {
      SpeechRecognition?: new () => {
        continuous: boolean;
        interimResults: boolean;
        onresult: ((event: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => void) | null;
        onerror: (() => void) | null;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        continuous: boolean;
        interimResults: boolean;
        onresult: ((event: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => void) | null;
        onerror: (() => void) | null;
        start: () => void;
      };
    };
    const Ctor = W.SpeechRecognition ?? W.webkitSpeechRecognition;
    if (!Ctor) {
      reject(new Error("Speech recognition not supported"));
      return;
    }
    const rec = new Ctor();
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (event) => {
      const text = event.results[0]?.[0]?.transcript ?? "";
      resolve(text);
    };
    rec.onerror = () => reject(new Error("Speech recognition failed"));
    rec.start();
  });
}
