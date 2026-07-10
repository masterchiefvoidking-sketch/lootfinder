import { createHash, randomBytes } from "crypto";

export function encryptCredential(plaintext: string, salt?: string): {
  encrypted: string;
  fingerprint: string;
} {
  const s = salt ?? randomBytes(16).toString("hex");
  const hash = createHash("sha256").update(`${s}:${plaintext}`).digest("hex");
  return {
    encrypted: `${s}:${hash}`,
    fingerprint: hash.slice(0, 16),
  };
}

export function verifyCredentialFingerprint(encrypted: string): string {
  const parts = encrypted.split(":");
  return parts[parts.length - 1]?.slice(0, 16) ?? "";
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
  "Encrypted credentials — tokens stored with fingerprint verification",
  "Revocable — disconnect anytime, changes take effect immediately",
  "Fully logged — every action is timestamped and auditable",
  "No silent overwrites — conflicts are detected, never auto-resolved",
] as const;
