# Camera Integration

## Supported via `FieldCaptureHub`

- Take photo (`capture="environment"`)
- Attach photo / PDF
- Scan receipt
- Scan flyer / document
- Equipment plate, invoice, permit (via file input + metadata mode)

## Storage

Original blobs stored in IndexedDB `media` store via `storeMediaBlob()`.  
Metadata references `mediaId` in mutation payload — not uploaded twice on sync.

## Association

Captures can link to `projectId` and `opportunityId` (optional fields).  
`createOpportunity: true` uses existing category inference — no new business logic.
