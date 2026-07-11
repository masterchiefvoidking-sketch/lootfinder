import { describe, it, expect, beforeAll, afterAll } from "vitest";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  createSavedSearch,
  getSavedSearch,
  deleteSavedSearch,
  listSavedSearches,
} from "@/lib/search";
import {
  assertCanonicalSavedSearchOwned,
  assertSearchExecutionOwned,
} from "@/lib/auth/ownership";
import { AuthorizationError } from "@/lib/auth/authorization";

const USER_A = "search-test-user-a";
const USER_B = "search-test-user-b";

async function createUser(id: string, email: string) {
  const passwordHash = await bcrypt.hash("testpass", 4);
  return prisma.user.upsert({
    where: { id },
    create: { id, email, name: email, passwordHash, role: "USER" },
    update: { email, passwordHash },
  });
}

describe("canonical saved search ownership", () => {
  let profileA: string;
  let searchA: string;

  beforeAll(async () => {
    await createUser(USER_A, "search-a@test.local");
    await createUser(USER_B, "search-b@test.local");
    const pA = await prisma.userProfile.create({
      data: { userId: USER_A, name: "A", isActive: true },
    });
    profileA = pA.id;

    const created = await createSavedSearch(USER_A, {
      profileId: profileA,
      name: "Grant Search",
      context: "OPPORTUNITY",
      queryText: "grants",
      filters: { version: "search-filters-v1", categories: ["GRANTS"] },
    });
    searchA = created.id;
  });

  afterAll(async () => {
    await prisma.searchExecution.deleteMany({ where: { userId: { in: [USER_A, USER_B] } } });
    await prisma.canonicalSavedSearch.deleteMany({ where: { userId: { in: [USER_A, USER_B] } } });
    await prisma.userProfile.deleteMany({ where: { userId: { in: [USER_A, USER_B] } } });
    await prisma.user.deleteMany({ where: { id: { in: [USER_A, USER_B] } } });
  });

  it("scopes getSavedSearch to owner", async () => {
    const search = await getSavedSearch(USER_A, searchA);
    expect(search.name).toBe("Grant Search");
    await expect(getSavedSearch(USER_B, searchA)).rejects.toBeInstanceOf(AuthorizationError);
  });

  it("assertCanonicalSavedSearchOwned blocks cross-user access", async () => {
    await assertCanonicalSavedSearchOwned(USER_A, searchA);
    await expect(assertCanonicalSavedSearchOwned(USER_B, searchA)).rejects.toBeInstanceOf(
      AuthorizationError,
    );
  });

  it("listSavedSearches returns only user searches", async () => {
    const listA = await listSavedSearches(USER_A);
    const listB = await listSavedSearches(USER_B);
    expect(listA.some((s) => s.id === searchA)).toBe(true);
    expect(listB.some((s) => s.id === searchA)).toBe(false);
  });

  it("profile-owned search requires matching profile", async () => {
    const search = await getSavedSearch(USER_A, searchA);
    expect(search.profileId).toBe(profileA);
  });

  it("delete detaches radar watchlists (policy DETACH_AND_DISABLE)", async () => {
    const toDelete = await createSavedSearch(USER_A, {
      profileId: profileA,
      name: "Delete me",
      context: "OPPORTUNITY",
    });
    const watchlist = await prisma.radarWatchlist.create({
      data: {
        profileId: profileA,
        savedSearchId: toDelete.id,
        name: "Linked",
        isActive: true,
      },
    });
    await deleteSavedSearch(USER_A, toDelete.id);
    const updated = await prisma.radarWatchlist.findUniqueOrThrow({ where: { id: watchlist.id } });
    expect(updated.savedSearchId).toBeNull();
    expect(updated.isActive).toBe(false);
    await prisma.radarWatchlist.delete({ where: { id: watchlist.id } });
  });

  it("execution ownership is user-scoped", async () => {
    const search = await createSavedSearch(USER_A, {
      name: "Exec test",
      context: "OPPORTUNITY",
    });
    const execution = await prisma.searchExecution.create({
      data: {
        userId: USER_A,
        savedSearchId: search.id,
        context: "OPPORTUNITY",
        status: "COMPLETED",
        resultCount: 0,
      },
    });
    await assertSearchExecutionOwned(USER_A, execution.id);
    await expect(assertSearchExecutionOwned(USER_B, execution.id)).rejects.toBeInstanceOf(
      AuthorizationError,
    );
    await prisma.searchExecution.delete({ where: { id: execution.id } });
    await prisma.canonicalSavedSearch.delete({ where: { id: search.id } });
  });
});
