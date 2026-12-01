import { type ClientSession, Types } from "mongoose";
import { MembershipModel } from "./membership.model.js";

export function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

export async function ensureMembershipIndexes(): Promise<void> {
  await MembershipModel.createIndexes();
}

export async function isUserMember(
  userId: string,
  circleId: string,
  session?: ClientSession,
): Promise<boolean> {
  if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(circleId)) {
    return false;
  }
  const query = MembershipModel.countDocuments({
    user: new Types.ObjectId(userId),
    circle: new Types.ObjectId(circleId),
  });
  if (session !== undefined) {
    query.session(session);
  }
  const count = await query.exec();
  return count > 0;
}

export async function findUserCircleIds(userId: string): Promise<Set<string>> {
  if (!Types.ObjectId.isValid(userId)) {
    return new Set();
  }
  const memberships = await MembershipModel.find({
    user: new Types.ObjectId(userId),
  })
    .select("circle")
    .lean<{ circle: Types.ObjectId }[]>()
    .exec();

  return new Set(memberships.map((entry) => entry.circle.toString()));
}

export async function insertMembership(
  userId: string,
  circleId: string,
  session?: ClientSession,
): Promise<boolean> {
  if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(circleId)) {
    return false;
  }
  const userObjectId = new Types.ObjectId(userId);
  const circleObjectId = new Types.ObjectId(circleId);
  try {
    const result = await MembershipModel.updateOne(
      { user: userObjectId, circle: circleObjectId },
      { $setOnInsert: { user: userObjectId, circle: circleObjectId } },
      session !== undefined ? { upsert: true, session } : { upsert: true },
    ).exec();
    return result.upsertedCount === 1;
  } catch (error) {
    if (session === undefined && isDuplicateKeyError(error)) {
      return false;
    }
    throw error;
  }
}

export async function deleteMembership(
  userId: string,
  circleId: string,
  session?: ClientSession,
): Promise<boolean> {
  if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(circleId)) {
    return false;
  }
  const query = MembershipModel.deleteOne({
    user: new Types.ObjectId(userId),
    circle: new Types.ObjectId(circleId),
  });
  if (session !== undefined) {
    query.session(session);
  }
  const result = await query.exec();
  return result.deletedCount === 1;
}
