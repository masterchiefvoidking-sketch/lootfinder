"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { extractTextFromCapture } from "@/lib/mobile/ocr";
import { routeScannedCode, scanLabel } from "@/lib/mobile/qr";
import { captureFromFileInput, CAMERA_ACCEPT, RECEIPT_ACCEPT } from "@/lib/mobile/client/camera";
import { buildVoiceMeta, isMediaRecorderSupported, isSpeechRecognitionSupported, transcribeFromSpeechRecognition } from "@/lib/mobile/client/voice";
import { storeMediaBlob } from "@/lib/mobile/client/cache";
import { useOffline } from "./offline-provider";
import type { FieldCaptureType } from "@/generated/prisma/client";

const TYPE_BY_MODE: Record<string, FieldCaptureType> = {
  photo: "PHOTO",
  receipt: "RECEIPT",
  scan: "OTHER",
  voice: "VOICE_NOTE",
  qr: "OTHER",
};

export function FieldCaptureHub({ mode = "photo" }: { mode?: string }) {
  const { enqueueAndSync } = useOffline();
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [ocrText, setOcrText] = useState("");
  const [scanResult, setScanResult] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const captureType = TYPE_BY_MODE[mode] ?? "PHOTO";

  async function handleFile(file: File) {
    const captured = await captureFromFileInput(file);
    const mediaId = `media-${Date.now()}`;
    await storeMediaBlob(mediaId, captured.blob, { mimeType: captured.mimeType, mode });
    const extracted = extractTextFromCapture(notes || file.name);
    setOcrText(extracted.text);
    if (!title) setTitle(file.name.replace(/\.[^.]+$/, ""));
    setMessage("Photo attached — original preserved in offline storage.");
  }

  async function handleVoice() {
    if (!isMediaRecorderSupported()) {
      setMessage("Voice recording not supported on this device.");
      return;
    }
    setLoading(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.start();
      await new Promise((r) => setTimeout(r, 3000));
      recorder.stop();
      await new Promise<void>((resolve) => {
        recorder.onstop = () => resolve();
      });
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunks, { type: "audio/webm" });
      const meta = buildVoiceMeta(3000, "audio/webm");
      await storeMediaBlob(meta.audioRef, blob, { ...meta } as Record<string, unknown>);
      if (isSpeechRecognitionSupported()) {
        try {
          const transcript = await transcribeFromSpeechRecognition();
          setNotes(transcript);
          setOcrText(transcript);
        } catch {
          setMessage("Audio saved. Transcription unavailable — add notes manually.");
        }
      }
      if (!title) setTitle(`Voice note ${new Date().toLocaleString()}`);
      setMessage("Voice note recorded — audio preserved.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setMessage("Title required");
      return;
    }
    setLoading(true);
    const extracted = extractTextFromCapture(`${notes}\n${ocrText}`);
    const mutation = {
      id: crypto.randomUUID(),
      clientMutationId: crypto.randomUUID(),
      type: "field_capture" as const,
      payload: {
        captureType,
        title: title.trim(),
        notes: notes.trim(),
        ocrText: extracted.text || ocrText,
        metadata: { mode, scanResult, ocrFields: extracted.fields },
        createOpportunity: true,
        localVersion: 1,
      },
      status: "queued" as const,
      attempts: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await enqueueAndSync(mutation);
    setMessage("Saved locally — will sync when online.");
    setTitle("");
    setNotes("");
    setOcrText("");
    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="capture-title">Title</Label>
        <Input id="capture-title" value={title} onChange={(e) => setTitle(e.target.value)} required />
      </div>

      {(mode === "photo" || mode === "receipt" || mode === "scan") && (
        <div className="space-y-2">
          <Label>Camera / file</Label>
          <input
            ref={fileRef}
            type="file"
            accept={mode === "receipt" ? RECEIPT_ACCEPT : CAMERA_ACCEPT}
            capture="environment"
            className="text-sm w-full min-h-[44px]"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
            }}
          />
        </div>
      )}

      {mode === "voice" && (
        <Button type="button" onClick={() => void handleVoice()} disabled={loading} className="w-full min-h-[44px]">
          Record 3s voice note
        </Button>
      )}

      {mode === "qr" && (
        <div className="space-y-2">
          <Label htmlFor="qr-input">Paste or type scanned code</Label>
          <Input
            id="qr-input"
            value={scanResult}
            onChange={(e) => {
              setScanResult(e.target.value);
              const route = routeScannedCode(e.target.value);
              setMessage(`${scanLabel(route)}`);
            }}
            placeholder="QR / barcode content"
          />
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="capture-notes">Notes</Label>
        <Textarea id="capture-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
      </div>

      {ocrText && (
        <div className="space-y-1 text-xs text-muted-foreground">
          <Label>OCR text (stored separately)</Label>
          <p className="rounded border border-border p-2 bg-secondary/30 whitespace-pre-wrap">{ocrText}</p>
        </div>
      )}

      {message && <p className="text-sm text-primary">{message}</p>}

      <Button type="submit" disabled={loading} className="w-full min-h-[44px]">
        {loading ? "Saving…" : "Save capture"}
      </Button>
    </form>
  );
}
