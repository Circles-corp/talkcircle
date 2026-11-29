import mongoose from "mongoose";
import { isDBConnected } from "../../shared/config/db.js";
import { AppError } from "../../shared/utils/AppError.js";
import {
  decrementMemberCount,
  ensureCircleIndexes,
  findCircleBySlug,
  findCircles,
  incrementMemberCount,
  upsertCircleSeeds,
} from "./circle.repository.js";
import type { PublicCircle, SeedResult } from "./circle.types.js";
import { CIRCLE_SEEDS } from "./circleSeeds.js";
import {
  deleteMembership,
  ensureMembershipIndexes,
  findUserCircleIds,
  insertMembership,
  isUserMember,
} from "./membership.repository.js";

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

  const items: PublicCircle[] = circles.map((circle) => ({
    id: circle.id,
    name: circle.name,
    slug: circle.slug,
    category: circle.category,
    description: circle.description,
    memberCount: circle.memberCount,
    isMember: userCircleIds.has(circle.id),
  }));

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

  return {
    circle: {
      id: circle.id,
      name: circle.name,
      slug: circle.slug,
      category: circle.category,
      description: circle.description,
      memberCount: circle.memberCount,
      isMember,
    },
  };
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
    return {
      circle: {
        id: circle.id,
        name: circle.name,
        slug: circle.slug,
        category: circle.category,
        description: circle.description,
        memberCount: circle.memberCount,
        isMember: true,
      },
    };
  }

  let session: mongoose.ClientSession | undefined;
  if (isDBConnected()) {
    try {
      session = await mongoose.startSession();
      session.startTransaction();
    } catch {
      session = undefined;
    }
  }

  try {
    const inserted = await insertMembership(userId, circle.id, session);
    let updatedCircle = circle;

    if (inserted) {
      const updated = await incrementMemberCount(circle.id, session);
      if (updated !== null) {
        updatedCircle = updated;
      }
    }

    if (session !== undefined) {
      await session.commitTransaction();
    }

    return {
      circle: {
        id: updatedCircle.id,
        name: updatedCircle.name,
        slug: updatedCircle.slug,
        category: updatedCircle.category,
        description: updatedCircle.description,
        memberCount: updatedCircle.memberCount,
        isMember: true,
      },
    };
  } catch (error) {
    if (session !== undefined) {
      await session.abortTransaction();
    }
    throw error;
  } finally {
    if (session !== undefined) {
      await session.endSession();
    }
  }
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
    return {
      circle: {
        id: circle.id,
        name: circle.name,
        slug: circle.slug,
        category: circle.category,
        description: circle.description,
        memberCount: circle.memberCount,
        isMember: false,
      },
    };
  }

  let session: mongoose.ClientSession | undefined;
  if (isDBConnected()) {
    try {
      session = await mongoose.startSession();
      session.startTransaction();
    } catch {
      session = undefined;
    }
  }

  try {
    const deleted = await deleteMembership(userId, circle.id, session);
    let updatedCircle = circle;

    if (deleted) {
      const updated = await decrementMemberCount(circle.id, session);
      if (updated !== null) {
        updatedCircle = updated;
      }
    }

    if (session !== undefined) {
      await session.commitTransaction();
    }

    return {
      circle: {
        id: updatedCircle.id,
        name: updatedCircle.name,
        slug: updatedCircle.slug,
        category: updatedCircle.category,
        description: updatedCircle.description,
        memberCount: Math.max(0, updatedCircle.memberCount),
        isMember: false,
      },
    };
  } catch (error) {
    if (session !== undefined) {
      await session.abortTransaction();
    }
    throw error;
  } finally {
    if (session !== undefined) {
      await session.endSession();
    }
  }
}
