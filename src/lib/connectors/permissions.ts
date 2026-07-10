import type { PermissionScope } from "./types";
import { PERMISSION_LABELS } from "./types";

export interface PermissionState {
  scope: PermissionScope;
  granted: boolean;
  grantedAt?: Date;
  revokedAt?: Date;
  explanation: string;
}

export function validatePermissionGrant(
  scope: PermissionScope,
  requestedScopes: PermissionScope[],
  isReadOnlyDefault: boolean,
): { allowed: boolean; reason: string } {
  if (!requestedScopes.includes(scope)) {
    return { allowed: false, reason: `Scope ${scope} was not requested` };
  }

  const writeScopes: PermissionScope[] = ["WRITE_CALENDAR", "WRITE_FILES", "EXPORT_DATA"];
  if (isReadOnlyDefault && writeScopes.includes(scope)) {
    return {
      allowed: false,
      reason: `${PERMISSION_LABELS[scope]} requires explicit user approval — connectors are read-only by default`,
    };
  }

  return { allowed: true, reason: "Permission granted" };
}

export function revokePermission(
  permissions: PermissionState[],
  scope: PermissionScope,
): PermissionState[] {
  return permissions.map((p) =>
    p.scope === scope ? { ...p, granted: false, revokedAt: new Date() } : p,
  );
}

export function grantPermissions(
  existing: PermissionState[],
  scopes: PermissionScope[],
  explanations: Partial<Record<PermissionScope, string>> = {},
): PermissionState[] {
  const now = new Date();
  const map = new Map(existing.map((p) => [p.scope, p]));

  for (const scope of scopes) {
    map.set(scope, {
      scope,
      granted: true,
      grantedAt: now,
      revokedAt: undefined,
      explanation: explanations[scope] ?? PERMISSION_LABELS[scope],
    });
  }

  return Array.from(map.values());
}

export function activePermissions(permissions: PermissionState[]): PermissionScope[] {
  return permissions.filter((p) => p.granted).map((p) => p.scope);
}

export function permissionDiff(
  before: PermissionState[],
  after: PermissionState[],
): { granted: PermissionScope[]; revoked: PermissionScope[] } {
  const beforeActive = new Set(activePermissions(before));
  const afterActive = new Set(activePermissions(after));
  return {
    granted: [...afterActive].filter((s) => !beforeActive.has(s)),
    revoked: [...beforeActive].filter((s) => !afterActive.has(s)),
  };
}
