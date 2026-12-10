import { type ClientSession, Types } from "mongoose";
import { isDuplicateKeyError } from "../../shared/utils/transaction.js";
import { FollowModel } from "./follow.model.js";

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
