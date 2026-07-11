# Saved Search Domain Boundaries

## Saved Search (Canonical)

Reusable user-owned search definition stored in `CanonicalSavedSearch`.

**Owns:** name, query text, structured filters, context, sort, notification mode, active state, execution metadata.

**Does not own:** radar scheduling, change detection, marketplace acquisition intent, source bookmark URLs.

## Search Execution

One run of a saved or previewed query in `SearchExecution`.

**Owns:** input snapshot, status, result count, timing, error summary.

**Does not own:** the live definition (which may change after execution).

## Search History

User behavior in `SearchHistory` — queries run, clicks, applications.

**Not** a saved search. Does not auto-create notifications or radar watches.

## Radar Watch

Monitoring workflow in `RadarWatchlist`.

**Owns:** check cadence metadata, snapshots, change detection, materiality, alert behavior.

**References:** `savedSearchId` → canonical criteria. Embedded `filters` JSON retained only as legacy snapshot.

## Marketplace Wishlist

Domain acquisition goal — target item, price, brands.

May reference a marketplace-context canonical search in future; not replaced by generic saved search.

## Source Saved URL

`SavedSearch` in import-queue domain — bookmarked external source location.

Not collapsed into canonical opportunity search model.

## Notification Rules

Saved search `notificationMode` (NONE, IN_APP, DIGEST, IMPORTANT_ONLY) configures preference only.

Actual delivery uses Phase 2A canonical notifications via radar/automation events.
