import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "../../shared/utils/AppError.js";
import { resetFakeStores, seedFakeCircle } from "../../test/fakeStores.js";
import type { CircleItem } from "./circle.types.js";

vi.mock("./circle.repository.js", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("./circle.repository.js")>();
  const fakes = await import("../../test/fakeStores.js");
  return {
    ...original,
    findCircles: fakes.findFakeCircles,
    findCircleBySlug: fakes.findFakeCircleBySlug,
    findCircleById: fakes.findFakeCircleById,
    incrementMemberCount: fakes.incrementFakeMemberCount,
    decrementMemberCount: fakes.decrementFakeMemberCount,
  };
});

vi.mock("./membership.repository.js", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("./membership.repository.js")>();
  const fakes = await import("../../test/fakeStores.js");
  return {
    ...original,
    isUserMember: fakes.isFakeUserMember,
    findUserCircleIds: fakes.findFakeUserCircleIds,
    insertMembership: fakes.insertFakeMembership,
    deleteMembership: fakes.deleteFakeMembership,
  };
});

const { getCircleBySlug, joinCircle, leaveCircle, listCircles } =
  await import("./circles.service.js");

const MOCK_CIRCLE: CircleItem = {
  id: "674000000000000000000001",
  name: "Premier League",
  slug: "premier-league",
  category: "football",
  description: "English top-flight football discussion.",
  memberCount: 5,
  createdAt: new Date().toISOString(),
};

beforeEach(() => {
  resetFakeStores();
  seedFakeCircle(MOCK_CIRCLE);
});

describe("circles.service", () => {
  const testUserId = "674000000000000000000099";

  it("lists all circles with isMember false when unauthenticated", async () => {
    const result = await listCircles();
    expect(result.items.length).toBe(1);
    expect(result.items[0]?.isMember).toBe(false);
  });

  it("gets a single circle by slug", async () => {
    const result = await getCircleBySlug("premier-league");
    expect(result.circle.slug).toBe("premier-league");
    expect(result.circle.isMember).toBe(false);
  });

  it("throws 404 when getting a non-existent circle", async () => {
    await expect(getCircleBySlug("unknown-circle")).rejects.toThrow(AppError);
  });

  it("joins a circle idempotently and increments member count", async () => {
    const joined = await joinCircle("premier-league", testUserId);
    expect(joined.circle.isMember).toBe(true);
    expect(joined.circle.memberCount).toBe(6);

    const doubleJoined = await joinCircle("premier-league", testUserId);
    expect(doubleJoined.circle.isMember).toBe(true);
    expect(doubleJoined.circle.memberCount).toBe(6);

    const listing = await listCircles(testUserId);
    expect(listing.items[0]?.isMember).toBe(true);
  });

  it("leaves a circle idempotently and decrements member count", async () => {
    await joinCircle("premier-league", testUserId);

    const left = await leaveCircle("premier-league", testUserId);
    expect(left.circle.isMember).toBe(false);
    expect(left.circle.memberCount).toBe(5);

    const doubleLeft = await leaveCircle("premier-league", testUserId);
    expect(doubleLeft.circle.isMember).toBe(false);
    expect(doubleLeft.circle.memberCount).toBe(5);
  });

  it("throws 404 when joining a non-existent circle", async () => {
    await expect(joinCircle("does-not-exist", testUserId)).rejects.toThrow(
      AppError,
    );
  });

  it("throws 404 when leaving a non-existent circle", async () => {
    await expect(leaveCircle("does-not-exist", testUserId)).rejects.toThrow(
      AppError,
    );
  });

  it("handles concurrent join calls for the same user without double counting", async () => {
    const results = await Promise.all([
      joinCircle("premier-league", testUserId),
      joinCircle("premier-league", testUserId),
      joinCircle("premier-league", testUserId),
      joinCircle("premier-league", testUserId),
      joinCircle("premier-league", testUserId),
    ]);

    for (const result of results) {
      expect(result.circle.isMember).toBe(true);
      expect(result.circle.memberCount).toBe(6);
    }
  });

  it("handles concurrent leave calls for the same user without double decrementing", async () => {
    await joinCircle("premier-league", testUserId);

    const results = await Promise.all([
      leaveCircle("premier-league", testUserId),
      leaveCircle("premier-league", testUserId),
      leaveCircle("premier-league", testUserId),
      leaveCircle("premier-league", testUserId),
      leaveCircle("premier-league", testUserId),
    ]);

    for (const result of results) {
      expect(result.circle.isMember).toBe(false);
      expect(result.circle.memberCount).toBe(5);
    }
  });

  it("recovers cleanly if insertMembership throws a duplicate key error", async () => {
    const membershipRepo = await import("./membership.repository.js");
    const spy = vi
      .spyOn(membershipRepo, "insertMembership")
      .mockRejectedValueOnce(
        Object.assign(new Error("E11000 duplicate key"), { code: 11000 }),
      );

    const result = await joinCircle("premier-league", testUserId);
    expect(result.circle.isMember).toBe(true);
    expect(result.circle.memberCount).toBe(5);
    spy.mockRestore();
  });
});
