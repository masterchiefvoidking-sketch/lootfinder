# Voice Notes

## Recording

`FieldCaptureHub` records 3-second clips via `MediaRecorder` when mode=voice.

## Transcription

Optional Web Speech API via `transcribeFromSpeechRecognition()`.  
Failure falls back to manual notes — audio always preserved.

## Storage

- Audio blob in IndexedDB `media` store
- `VoiceCaptureMeta` includes `audioRef`, duration, mimeType, optional transcript
- `FieldCaptureType.VOICE_NOTE` on sync

## LootLord

Copilot panel adds microphone button for voice-to-text input into existing chat — no new AI intents.
