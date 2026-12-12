import { type ClientSession, Types } from "mongoose";
import { isDuplicateKeyError } from "../../shared/utils/transaction.js";
import { FollowModel, type FollowRecord } from "./follow.model.js";
import type { FollowEdge, FollowSide } from "./profiles.types.js";

function bothValid(followerId: string, followingId: string): boolean {
  return (
    Types.ObjectId.isValid(followerId) && Types.ObjectId.isValid(followingId)
  );
}

export async function isFollowing(
  followerId: string,
  followingId: string,
): Promise<boolean> {
  if (!bothValid(followerId, followingId)) {
    return false;
  }
  const count = await FollowModel.countDocuments({
    follower: new Types.ObjectId(followerId),
    following: new Types.ObjectId(followingId),
  }).exec();
  return count > 0;
}

export async function insertFollow(
  followerId: string,
  followingId: string,
  session?: ClientSession,
): Promise<boolean> {
  if (!bothValid(followerId, followingId)) {
    return false;
  }
  const follower = new Types.ObjectId(followerId);
  const following = new Types.ObjectId(followingId);
  try {
    const result = await FollowModel.updateOne(
      { follower, following },
      { $setOnInsert: { follower, following } },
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

export async function deleteFollow(
  followerId: string,
  followingId: string,
  session?: ClientSession,
): Promise<boolean> {
  if (!bothValid(followerId, followingId)) {
    return false;
  }
  const query = FollowModel.deleteOne({
    follower: new Types.ObjectId(followerId),
    following: new Types.ObjectId(followingId),
  });
  if (session !== undefined) {
    query.session(session);
  }
  const result = await query.exec();
  return result.deletedCount === 1;
}

type LeanFollow = FollowRecord & { _id: Types.ObjectId };

export async function findFollowPage(
  side: FollowSide,
  userId: string,
  limit: number,
  cursor?: string,
): Promise<FollowEdge[]> {
  if (!Types.ObjectId.isValid(userId)) {
    return [];
  }
  const owner = new Types.ObjectId(userId);
  const filter: Record<string, unknown> =
    side === "followers" ? { following: owner } : { follower: owner };
  if (cursor !== undefined) {
    if (!Types.ObjectId.isValid(cursor)) {
      return [];
    }
    filter._id = { $lt: new Types.ObjectId(cursor) };
  }
  const follows = await FollowModel.find(filter)
    .sort({ _id: -1 })
    .limit(limit)
    .lean<LeanFollow[]>()
    .exec();
  return follows.map((follow) => ({
    id: follow._id.toString(),
    userId:
      side === "followers"
        ? follow.follower.toString()
        : follow.following.toString(),
  }));
}
