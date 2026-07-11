import { requireUser } from "./session";
import { AuthorizationError } from "./authorization";

/** Resolve the active user ID for data scoping. Never accepts arbitrary passed IDs without ownership checks. */
export async function resolveUserId(): Promise<string> {
  const user = await requireUser();
  return user.userId;
}

export function scopeByUser<T extends { userId?: string }>(userId: string): { userId: string } & T {
  return { userId } as { userId: string } & T;
}

export function forbidden(): never {
  throw new AuthorizationError("ACTION_NOT_ALLOWED");
}
