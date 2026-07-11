# Mobile Security

- Offline cache keyed per user (`offlineCacheKey`)
- Sensitive field names redacted before queue persistence
- Auth required for all server sync actions (`requireAuthContext`)
- Session expiration unchanged from Campaign 3 security model
- Service worker does not cache authenticated API responses
- Media blobs remain on device until explicit sync + server ack
- Logout should clear IndexedDB user mutations (`clearUserOfflineData`)

## Financial data

No new financial calculations offline. Cached opportunity values are read-only snapshots.
