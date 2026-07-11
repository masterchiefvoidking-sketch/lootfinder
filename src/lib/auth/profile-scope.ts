import { prisma } from "@/lib/prisma";
import { assertProfileOwned } from "./ownership";
import { AuthorizationError } from "./authorization";
import { resolveUserId } from "./scoping";

/**
 * Resolve a profile ID that belongs to the authenticated user.
 * Never returns null — throws if profile is missing or not owned.
 */
export async function resolveOwnedProfileId(
  userId: string,
  profileId?: string | null,
): Promise<string> {
  if (profileId) {
    await assertProfileOwned(userId, profileId);
    return profileId;
  }

  const active = await prisma.userProfile.findFirst({
    where: { userId, isActive: true },
    select: { id: true },
  });

  if (!active) {
    throw new AuthorizationError("PROFILE_NOT_OWNED", "Resource unavailable");
  }

  return active.id;
}

/** Session-aware wrapper for server components and services. */
export async function resolveOwnedProfileIdFromSession(
  profileId?: string | null,
): Promise<string> {
  const userId = await resolveUserId();
  return resolveOwnedProfileId(userId, profileId);
}

/** Prisma where fragment for profile-scoped reads. */
export function whereProfileOwned(profileId: string) {
  return { profileId };
}

/** Resolve user + owned profile for service-layer scoping. */
export async function requireProfileScope(profileId?: string | null): Promise<{
  userId: string;
  profileId: string;
}> {
  const userId = await resolveUserId();
  const ownedProfileId = await resolveOwnedProfileId(userId, profileId);
  return { userId, profileId: ownedProfileId };
}
