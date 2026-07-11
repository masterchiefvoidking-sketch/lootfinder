import type { UserRole } from "@/generated/prisma/client";

export type { UserRole };

export type AuthenticatedPrincipal = {
  userId: string;
  email: string;
  role: UserRole;
  name?: string | null;
};

export type AuthContext = AuthenticatedPrincipal & {
  profileId: string | null;
};

export class AuthError extends Error {
  readonly status: 401 | 403;

  constructor(message: string, status: 401 | 403 = 401) {
    super(message);
    this.name = "AuthError";
    this.status = status;
  }
}
