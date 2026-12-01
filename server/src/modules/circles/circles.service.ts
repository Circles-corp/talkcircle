import mongoose from "mongoose";
import { isDBConnected } from "../../shared/config/db.js";
import { AppError } from "../../shared/utils/AppError.js";
import {
  decrementMemberCount,
  ensureCircleIndexes,
  findCircleById,
  findCircleBySlug,
  findCircles,
  incrementMemberCount,
  upsertCircleSeeds,
} from "./circle.repository.js";
import type { CircleItem, PublicCircle, SeedResult } from "./circle.types.js";
import { CIRCLE_SEEDS } from "./circleSeeds.js";
import {
  deleteMembership,
  ensureMembershipIndexes,
  findUserCircleIds,
  insertMembership,
  isDuplicateKeyError,
  isUserMember,
} from "./membership.repository.js";

function toPublicCircle(circle: CircleItem, isMember: boolean): PublicCircle {
  return {
    id: circle.id,
    name: circle.name,
    slug: circle.slug,
    category: circle.category,
    description: circle.description,
    memberCount: Math.max(0, circle.memberCount),
    isMember,
  };
}

function isTransactionsUnsupportedError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }
  if ("code" in error && error.code === 20) {
    return true;
  }
  if ("message" in error && typeof error.message === "string") {
    return (
      error.message.includes("Transaction numbers are only allowed") ||
      error.message.includes("does not support retryable writes")
    );
  }
  return false;
}

async function runInTransaction<T>(
  work: (session?: mongoose.ClientSession) => Promise<T>,
): Promise<T> {
  if (!isDBConnected()) {
    return work(undefined);
  }

  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(() => work(session));
  } catch (error) {
    if (isTransactionsUnsupportedError(error)) {
      return work(undefined);
    }
    throw error;
  } finally {
    await session.endSession();
  }
}

export async function seedCircles(): Promise<SeedResult> {
  await ensureCircleIndexes();
  await ensureMembershipIndexes();
  return upsertCircleSeeds(CIRCLE_SEEDS);
}

export async function listCircles(
  userId?: string,
): Promise<{ items: PublicCircle[] }> {
  const circles = await findCircles();
  const userCircleIds =
    userId !== undefined && userId !== ""
      ? await findUserCircleIds(userId)
      : new Set<string>();

  const items: PublicCircle[] = circles.map((circle) =>
    toPublicCircle(circle, userCircleIds.has(circle.id)),
  );

  return { items };
}

export async function getCircleBySlug(
  slug: string,
  userId?: string,
): Promise<{ circle: PublicCircle }> {
  const circle = await findCircleBySlug(slug);
  if (circle === null) {
    throw new AppError(404, "CIRCLE_NOT_FOUND", "Circle not found.");
  }

  const isMember =
    userId !== undefined && userId !== ""
      ? await isUserMember(userId, circle.id)
      : false;

  return { circle: toPublicCircle(circle, isMember) };
}

export async function joinCircle(
  slug: string,
  userId: string,
): Promise<{ circle: PublicCircle }> {
  const circle = await findCircleBySlug(slug);
  if (circle === null) {
    throw new AppError(404, "CIRCLE_NOT_FOUND", "Circle not found.");
  }

  const alreadyMember = await isUserMember(userId, circle.id);
  if (alreadyMember) {
    return { circle: toPublicCircle(circle, true) };
  }

  let updatedCircle: CircleItem;
  try {
    updatedCircle = await runInTransaction(async (session) => {
      const memberNow = await isUserMember(userId, circle.id, session);
      if (memberNow) {
        const fresh = await findCircleById(circle.id, session);
        return fresh ?? circle;
      }

      const inserted = await insertMembership(userId, circle.id, session);
      if (inserted) {
        const updated = await incrementMemberCount(circle.id, session);
        return updated ?? circle;
      }

      const fresh = await findCircleById(circle.id, session);
      return fresh ?? circle;
    });
  } catch (error) {
    if (!isDuplicateKeyError(error)) {
      throw error;
    }
    const fresh = await findCircleById(circle.id);
    updatedCircle = fresh ?? circle;
  }

  return { circle: toPublicCircle(updatedCircle, true) };
}

export async function leaveCircle(
  slug: string,
  userId: string,
): Promise<{ circle: PublicCircle }> {
  const circle = await findCircleBySlug(slug);
  if (circle === null) {
    throw new AppError(404, "CIRCLE_NOT_FOUND", "Circle not found.");
  }

  const currentlyMember = await isUserMember(userId, circle.id);
  if (!currentlyMember) {
    return { circle: toPublicCircle(circle, false) };
  }

  const updatedCircle = await runInTransaction(async (session) => {
    const memberNow = await isUserMember(userId, circle.id, session);
    if (!memberNow) {
      const fresh = await findCircleById(circle.id, session);
      return fresh ?? circle;
    }

    const deleted = await deleteMembership(userId, circle.id, session);
    if (deleted) {
      const updated = await decrementMemberCount(circle.id, session);
      return updated ?? circle;
    }

    const fresh = await findCircleById(circle.id, session);
    return fresh ?? circle;
  });

  return { circle: toPublicCircle(updatedCircle, false) };
}
