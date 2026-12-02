import { type ClientSession, Types } from "mongoose";
import { CircleModel, type CircleRecord } from "./circle.model.js";
import type { CircleItem, CircleSeed, SeedResult } from "./circle.types.js";

type LeanCircle = CircleRecord & { _id: Types.ObjectId };

function toCircleItem(circle: LeanCircle): CircleItem {
  return {
    id: circle._id.toString(),
    name: circle.name,
    slug: circle.slug,
    category: circle.category,
    description: circle.description,
    memberCount: circle.memberCount,
    createdAt: circle.createdAt.toISOString(),
  };
}

export async function ensureCircleIndexes(): Promise<void> {
  await CircleModel.createIndexes();
}

export async function upsertCircleSeeds(
  seeds: readonly CircleSeed[],
): Promise<SeedResult> {
  if (seeds.length === 0) {
    return { created: 0, existing: 0 };
  }
  const operations = seeds.map((seed) => ({
    updateOne: {
      filter: { slug: seed.slug },
      update: {
        $setOnInsert: {
          name: seed.name,
          category: seed.category,
          description: seed.description,
          memberCount: 0,
        },
      },
      upsert: true,
    },
  }));
  const result = await CircleModel.bulkWrite(operations, { ordered: false });
  return {
    created: result.upsertedCount,
    existing: seeds.length - result.upsertedCount,
  };
}

export async function findCircles(): Promise<CircleItem[]> {
  const circles = await CircleModel.find()
    .sort({ category: 1, name: 1 })
    .lean<LeanCircle[]>()
    .exec();
  return circles.map(toCircleItem);
}

export async function findCircleBySlug(
  slug: string,
): Promise<CircleItem | null> {
  const circle = await CircleModel.findOne({ slug }).lean<LeanCircle>().exec();
  return circle === null ? null : toCircleItem(circle);
}

export async function findCircleById(
  id: string,
  session?: ClientSession,
): Promise<CircleItem | null> {
  if (!Types.ObjectId.isValid(id)) {
    return null;
  }
  const query = CircleModel.findById(id).lean<LeanCircle>();
  if (session !== undefined) {
    query.session(session);
  }
  const circle = await query.exec();
  return circle === null ? null : toCircleItem(circle);
}

export async function incrementMemberCount(
  circleId: string,
  session?: ClientSession,
): Promise<CircleItem | null> {
  if (!Types.ObjectId.isValid(circleId)) {
    return null;
  }
  const query = CircleModel.findByIdAndUpdate<LeanCircle>(
    circleId,
    { $inc: { memberCount: 1 } },
    { returnDocument: "after" },
  ).lean<LeanCircle>();
  if (session !== undefined) {
    query.session(session);
  }
  const updated = await query.exec();
  return updated === null ? null : toCircleItem(updated);
}

export async function decrementMemberCount(
  circleId: string,
  session?: ClientSession,
): Promise<CircleItem | null> {
  if (!Types.ObjectId.isValid(circleId)) {
    return null;
  }
  const query = CircleModel.findByIdAndUpdate<LeanCircle>(
    circleId,
    { $inc: { memberCount: -1 } },
    { returnDocument: "after" },
  ).lean<LeanCircle>();
  if (session !== undefined) {
    query.session(session);
  }
  const updated = await query.exec();
  return updated === null ? null : toCircleItem(updated);
}
