import { AuthError } from "./types";

export type AuthorizationReasonCode =
  | "AUTH_REQUIRED"
  | "OWNERSHIP_MISMATCH"
  | "PROFILE_NOT_OWNED"
  | "RESOURCE_UNAVAILABLE"
  | "ACTION_NOT_ALLOWED"
  | "AUDIT_WRITE_FAILED";

/** Safe authorization failure — never reveals other users or record existence details. */
export class AuthorizationError extends AuthError {
  readonly reasonCode: AuthorizationReasonCode;

  constructor(reasonCode: AuthorizationReasonCode, message = "Resource unavailable") {
    super(message, 403);
    this.name = "AuthorizationError";
    this.reasonCode = reasonCode;
  }
}

export function resourceUnavailable(reasonCode: AuthorizationReasonCode = "RESOURCE_UNAVAILABLE"): never {
  throw new AuthorizationError(reasonCode);
}
