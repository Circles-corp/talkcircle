import { AppError } from "../../shared/utils/AppError.js";
import {
  isDuplicateKeyError,
  runInTransaction,
} from "../../shared/utils/transaction.js";
import {
  decrementMemberCount,
  ensureCircleIndexes,
  findCircleById,
  findCircleBySlug,
  findCircles,
  incrementMemberCount,
  upsertCircleSeeds,
} from "./circle.repository.js";
import type {
  CircleItem,
  CircleRef,
  PublicCircle,
  SeedResult,
} from "./circle.types.js";
import { CIRCLE_SEEDS } from "./circleSeeds.js";
import {
  deleteMembership,
  ensureMembershipIndexes,
  findUserCircleIds,
  insertMembership,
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

function toCircleRef(circle: CircleItem): CircleRef {
  return { id: circle.id, slug: circle.slug, name: circle.name };
}

function circleNotFound(): AppError {
  return new AppError(404, "CIRCLE_NOT_FOUND", "Circle not found.");
}

export async function getCircleRefById(
  circleId: string,
): Promise<CircleRef | null> {
  const circle = await findCircleById(circleId);
  return circle === null ? null : toCircleRef(circle);
}

export async function getCircleRefBySlug(slug: string): Promise<CircleRef> {
  const circle = await findCircleBySlug(slug);
  if (circle === null) {
    throw circleNotFound();
  }
  return toCircleRef(circle);
}

export async function requireCircleMember(
  circleId: string,
  userId: string,
): Promise<CircleRef> {
  const circle = await findCircleById(circleId);
  if (circle === null) {
    throw circleNotFound();
  }
  const member = await isUserMember(userId, circle.id);
  if (!member) {
    throw new AppError(403, "NOT_A_MEMBER", "Join this circle to post in it.");
  }
  return toCircleRef(circle);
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
