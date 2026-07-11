import { createHash, randomBytes } from "crypto";

/** Hash a credential for fingerprint-only storage. Never persists the raw secret. */
export function hashCredentialFingerprint(plaintext: string, salt?: string): string {
  if (process.env.NODE_ENV === "production" && plaintext) {
    throw new Error(
      "Raw secrets cannot be stored in production. Use external secret management.",
    );
  }
  const s = salt ?? randomBytes(16).toString("hex");
  const hash = createHash("sha256").update(`${s}:${plaintext}`).digest("hex");
  return hash.slice(0, 16);
}

export function isWritePermission(scope: string): boolean {
  return ["WRITE_CALENDAR", "WRITE_FILES", "EXPORT_DATA"].includes(scope);
}

export function requiresExplicitApproval(action: string): boolean {
  const blocked = [
    "submit_application",
    "make_purchase",
    "modify_account",
    "delete_remote",
    "send_email",
    "transfer_funds",
  ];
  return blocked.includes(action);
}

export const SECURITY_PRINCIPLES = [
  "User-authorized — every connection requires explicit consent",
  "Read-only by default — write permissions need separate approval",
  "Permission-scoped — least-privilege access only",
  "Fingerprint-only credentials — raw secrets are never persisted",
  "Revocable — disconnect anytime, changes take effect immediately",
  "Fully logged — every action is timestamped and auditable",
  "No silent overwrites — conflicts are detected, never auto-resolved",
] as const;
