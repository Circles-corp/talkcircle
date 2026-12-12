import { type ClientSession, Types } from "mongoose";
import { UserModel, type UserRecord } from "./user.model.js";
import type {
  DuplicateUserField,
  FollowDelta,
  NewUser,
  ProfileUpdate,
  PublicUser,
  UserCredentials,
  UserSummary,
} from "./user.types.js";

type LeanUser = UserRecord & { _id: Types.ObjectId };

function toPublicUser(user: LeanUser): PublicUser {
  return {
    id: user._id.toString(),
    username: user.username,
    email: user.email,
    displayName: user.displayName,
    bio: user.bio,
    status: user.status ?? "",
    followerCount: user.followerCount,
    followingCount: user.followingCount,
    createdAt: user.createdAt.toISOString(),
  };
}

export async function findUserById(id: string): Promise<PublicUser | null> {
  if (!Types.ObjectId.isValid(id)) {
    return null;
  }
  const user = await UserModel.findById(id).lean<LeanUser>().exec();
  return user === null ? null : toPublicUser(user);
}

export async function findCredentialsByEmail(
  email: string,
): Promise<UserCredentials | null> {
  const user = await UserModel.findOne({ email })
    .select("+passwordHash")
    .lean<LeanUser>()
    .exec();
  if (user === null) {
    return null;
  }
  return { user: toPublicUser(user), passwordHash: user.passwordHash };
}

export async function insertUser(input: NewUser): Promise<PublicUser> {
  const created = await UserModel.create(input);
  return toPublicUser(created.toObject<LeanUser>());
}

export async function findUserByUsername(
  username: string,
): Promise<PublicUser | null> {
  const user = await UserModel.findOne({ username }).lean<LeanUser>().exec();
  return user === null ? null : toPublicUser(user);
}

export async function findUserSummaries(ids: string[]): Promise<UserSummary[]> {
  const validIds = ids.filter((id) => Types.ObjectId.isValid(id));
  if (validIds.length === 0) {
    return [];
  }
  const users = await UserModel.find({
    _id: { $in: validIds.map((id) => new Types.ObjectId(id)) },
  })
    .select("username displayName")
    .lean<LeanUser[]>()
    .exec();
  const byId = new Map<string, UserSummary>();
  for (const user of users) {
    const id = user._id.toString();
    byId.set(id, {
      id,
      username: user.username,
      displayName: user.displayName,
    });
  }
  const ordered: UserSummary[] = [];
  for (const id of validIds) {
    const summary = byId.get(id);
    if (summary !== undefined) {
      ordered.push(summary);
    }
  }
  return ordered;
}

export async function updateUserProfile(
  id: string,
  update: ProfileUpdate,
): Promise<PublicUser | null> {
  if (!Types.ObjectId.isValid(id)) {
    return null;
  }
  const user = await UserModel.findByIdAndUpdate(
    id,
    { $set: update },
    { returnDocument: "after", runValidators: true },
  )
    .lean<LeanUser>()
    .exec();
  return user === null ? null : toPublicUser(user);
}

type FollowCountField = "followerCount" | "followingCount";

async function adjustFollowCount(
  id: string,
  field: FollowCountField,
  delta: FollowDelta,
  session?: ClientSession,
): Promise<void> {
  const _id = new Types.ObjectId(id);
  const filter = delta > 0 ? { _id } : { _id, [field]: { $gt: 0 } };
  const query = UserModel.updateOne(filter, { $inc: { [field]: delta } });
  if (session !== undefined) {
    query.session(session);
  }
  await query.exec();
}

export async function changeFollowCounts(
  followerId: string,
  followingId: string,
  delta: FollowDelta,
  session?: ClientSession,
): Promise<void> {
  if (
    !Types.ObjectId.isValid(followerId) ||
    !Types.ObjectId.isValid(followingId)
  ) {
    return;
  }
  await adjustFollowCount(followerId, "followingCount", delta, session);
  await adjustFollowCount(followingId, "followerCount", delta, session);
}

export function duplicateUserField(error: unknown): DuplicateUserField | null {
  if (typeof error !== "object" || error === null) {
    return null;
  }
  if (!("code" in error) || error.code !== 11000) {
    return null;
  }
  if (!("keyPattern" in error)) {
    return null;
  }
  const pattern = error.keyPattern;
  if (typeof pattern !== "object" || pattern === null) {
    return null;
  }
  if ("email" in pattern) {
    return "email";
  }
  if ("username" in pattern) {
    return "username";
  }
  return null;
}
