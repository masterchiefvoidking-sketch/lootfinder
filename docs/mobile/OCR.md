# OCR

## Approach

Heuristic extraction via `extractTextFromCapture()` — no cloud OCR dependency in v1.

Extracts when possible:
- Dollar amounts
- Dates
- URLs
- Document type hints (rebate, invoice, permit, bid, grant)

## Storage

- `ocrText` column on `FieldCapture` — separate from `notes`
- Image originals unchanged in IndexedDB

## UI

Field capture hub shows OCR text in a read-only panel after extraction. Users can edit notes independently.
