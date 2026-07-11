# Notification Producer Guide

## Publishing

Modules must use the internal server-only API:

```ts
import { publishNotification } from "@/lib/notifications";

await publishNotification({
  userId,
  profileId,
  type: "DOCUMENT_EXPIRING",
  category: "DOCUMENT",
  priority: "HIGH",
  title: "Insurance document expires soon",
  message: "Your general liability certificate expires in 7 days.",
  source: { type: "DOCUMENT", id: document.id },
  action: {
    label: "Review document",
    url: `/vault/documents/${document.id}`,
  },
  dedupe: { key: `document-expiry:${document.id}:7-days` },
});
```

## Rules

1. Always pass `userId` — never infer from client input alone.
2. Use finite `NotificationType` values (see TYPE_CATALOG.md).
3. Provide deterministic `dedupe.key` for recurring events.
4. Do not write `prisma.notification.create()` directly.
5. Keep sensitive data out of `metadata`.
6. Deleted source objects must not break rendering — store title/message at publish time.

## Dedupe key examples

```
deadline:<opportunityId>:7d
radar:<radarEventId>
automation:<type>:<opportunityId>
approval:<approvalRequestId>
reminder:<reminderId>:<dueAt ISO>
price-alert:<priceAlertId>
```

## After dismissal

Repeated publishes with the same dedupe key do **not** revive dismissed notifications unless `dedupe.allowAfterDismissal: true`.

## Preference filtering

Use `isNotificationEnabled(userId, category, type)` before publishing non-critical events when user preferences exist.
