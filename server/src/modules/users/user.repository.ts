import { Types } from "mongoose";
import { UserModel, type UserRecord } from "./user.model.js";
import type {
  DuplicateUserField,
  NewUser,
  ProfileUpdate,
  PublicUser,
  UserCredentials,
} from "./user.types.js";

type LeanUser = UserRecord & { _id: Types.ObjectId };

function toPublicUser(user: LeanUser): PublicUser {
  return {
    id: user._id.toString(),
    username: user.username,
    email: user.email,
    displayName: user.displayName,
    bio: user.bio,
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
