import { AppError } from "../../shared/utils/AppError.js";
import {
  isDuplicateKeyError,
  runInTransaction,
} from "../../shared/utils/transaction.js";
import {
  getProfileByUsername,
  getUserSummaries,
  updateFollowCounts,
  type UserProfile,
} from "../users/index.js";
import {
  deleteFollow,
  findFollowPage,
  insertFollow,
  isFollowing,
} from "./follow.repository.js";
import type { FollowListQuery } from "./profiles.schemas.js";
import type {
  FollowListPage,
  FollowSide,
  ProfileView,
} from "./profiles.types.js";

function cannotFollowSelf(): AppError {
  return new AppError(400, "CANNOT_FOLLOW_SELF", "You can't follow yourself.");
}

async function findTarget(
  viewerId: string,
  username: string,
): Promise<UserProfile> {
  const target = await getProfileByUsername(username);
  if (target.id === viewerId) {
    throw cannotFollowSelf();
  }
  return target;
}

export async function getProfileView(
  viewerId: string,
  username: string,
): Promise<ProfileView> {
  const profile = await getProfileByUsername(username);
  if (profile.id === viewerId) {
    return { ...profile, isFollowing: false };
  }
  const following = await isFollowing(viewerId, profile.id);
  return { ...profile, isFollowing: following };
}

export async function followUser(
  viewerId: string,
  username: string,
): Promise<ProfileView> {
  const target = await findTarget(viewerId, username);
  try {
    await runInTransaction(async (session) => {
      const inserted = await insertFollow(viewerId, target.id, session);
      if (inserted) {
        await updateFollowCounts(viewerId, target.id, 1, session);
      }
    });
  } catch (error) {
    if (!isDuplicateKeyError(error)) {
      throw error;
    }
  }
  const fresh = await getProfileByUsername(username);
  return { ...fresh, isFollowing: true };
}

export async function unfollowUser(
  viewerId: string,
  username: string,
): Promise<ProfileView> {
  const target = await findTarget(viewerId, username);
  await runInTransaction(async (session) => {
    const deleted = await deleteFollow(viewerId, target.id, session);
    if (deleted) {
      await updateFollowCounts(viewerId, target.id, -1, session);
    }
  });
  const fresh = await getProfileByUsername(username);
  return { ...fresh, isFollowing: false };
}

export async function listFollows(
  side: FollowSide,
  username: string,
  query: FollowListQuery,
): Promise<FollowListPage> {
  const owner = await getProfileByUsername(username);
  const edges = await findFollowPage(
    side,
    owner.id,
    query.limit + 1,
    query.cursor,
  );
  const hasMore = edges.length > query.limit;
  const page = hasMore ? edges.slice(0, query.limit) : edges;
  const items = await getUserSummaries(page.map((edge) => edge.userId));
  const last = page.at(-1);
  return {
    items,
    nextCursor: hasMore && last !== undefined ? last.id : null,
  };
}
