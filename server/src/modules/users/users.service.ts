import type { ClientSession } from "mongoose";
import { AppError } from "../../shared/utils/AppError.js";
import {
  changeFollowCounts,
  duplicateUserField,
  findCredentialsByEmail,
  findUserById,
  findUserByUsername,
  findUserSummaries,
  insertUser,
  updateUserProfile,
} from "./user.repository.js";
import type {
  FollowDelta,
  NewUser,
  ProfileUpdate,
  PublicUser,
  UserCredentials,
  UserProfile,
  UserSummary,
} from "./user.types.js";

export function getUserById(id: string): Promise<PublicUser | null> {
  return findUserById(id);
}

export function getCredentialsByEmail(
  email: string,
): Promise<UserCredentials | null> {
  return findCredentialsByEmail(email);
}

export async function createUser(input: NewUser): Promise<PublicUser> {
  try {
    return await insertUser(input);
  } catch (error) {
    const field = duplicateUserField(error);
    if (field === "email") {
      throw new AppError(
        409,
        "EMAIL_TAKEN",
        "An account with that email already exists.",
      );
    }
    if (field === "username") {
      throw new AppError(409, "USERNAME_TAKEN", "That username is taken.");
    }
    throw error;
  }
}

export function toProfile(user: PublicUser): UserProfile {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    bio: user.bio,
    status: user.status,
    followerCount: user.followerCount,
    followingCount: user.followingCount,
    createdAt: user.createdAt,
  };
}

export async function getProfileByUsername(
  username: string,
): Promise<UserProfile> {
  const user = await findUserByUsername(username);
  if (user === null) {
    throw AppError.notFound("No one has that username.");
  }
  return toProfile(user);
}

export async function updateProfile(
  userId: string,
  update: ProfileUpdate,
): Promise<PublicUser> {
  const changes: ProfileUpdate = {};
  if (update.displayName !== undefined) {
    changes.displayName = update.displayName;
  }
  if (update.bio !== undefined) {
    changes.bio = update.bio;
  }
  if (update.status !== undefined) {
    changes.status = update.status;
  }
  if (Object.keys(changes).length === 0) {
    throw AppError.badRequest(
      "Send a display name, a bio or a status to change.",
    );
  }
  const user = await updateUserProfile(userId, changes);
  if (user === null) {
    throw AppError.unauthorized();
  }
  return user;
}

export function updateFollowCounts(
  followerId: string,
  followingId: string,
  delta: FollowDelta,
  session?: ClientSession,
): Promise<void> {
  return changeFollowCounts(followerId, followingId, delta, session);
}

export function getUserSummaries(ids: string[]): Promise<UserSummary[]> {
  return findUserSummaries(ids);
}
