import { type ClientSession, Types } from "mongoose";
import { MembershipModel } from "./membership.model.js";

function isDuplicateKeyError(error: unknown): boolean {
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
): Promise<boolean> {
  if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(circleId)) {
    return false;
  }
  const count = await MembershipModel.countDocuments({
    user: new Types.ObjectId(userId),
    circle: new Types.ObjectId(circleId),
  }).exec();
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
  try {
    await MembershipModel.create(
      [
        {
          user: new Types.ObjectId(userId),
          circle: new Types.ObjectId(circleId),
        },
      ],
      session !== undefined ? { session } : {},
    );
    return true;
  } catch (error) {
    if (isDuplicateKeyError(error)) {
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
