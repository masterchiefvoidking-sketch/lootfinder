import type { AuthenticatedPrincipal, AuthContext } from "./types";
import { AuthError } from "./types";
import { prisma } from "@/lib/prisma";

/** Test-only override — never set in production request paths. */
let testPrincipal: AuthenticatedPrincipal | null = null;

export function setTestAuthPrincipal(principal: AuthenticatedPrincipal | null) {
  testPrincipal = principal;
}

export function clearTestAuthPrincipal() {
  testPrincipal = null;
}

export async function getOptionalUser(): Promise<AuthenticatedPrincipal | null> {
  if (testPrincipal) return testPrincipal;

  const { auth } = await import("@/auth");
  const session = await auth();
  if (!session?.user?.id) return null;

  return {
    userId: session.user.id,
    email: session.user.email ?? "",
    role: session.user.role,
    name: session.user.name,
  };
}

export async function requireUser(): Promise<AuthenticatedPrincipal> {
  const user = await getOptionalUser();
  if (!user) throw new AuthError("Authentication required", 401);
  return user;
}

export async function requireRole(...roles: AuthenticatedPrincipal["role"][]) {
  const user = await requireUser();
  if (!roles.includes(user.role)) {
    throw new AuthError("Insufficient permissions", 403);
  }
  return user;
}

export async function getActiveProfileIdForUser(userId: string): Promise<string | null> {
  const profile = await prisma.userProfile.findFirst({
    where: { userId, isActive: true },
    select: { id: true },
  });
  return profile?.id ?? null;
}

export async function requireAuthContext(): Promise<AuthContext> {
  const user = await requireUser();
  const profileId = await getActiveProfileIdForUser(user.userId);
  return { ...user, profileId };
}
