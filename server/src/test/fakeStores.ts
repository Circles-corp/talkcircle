import { randomUUID } from "node:crypto";
import type { CircleItem } from "../modules/circles/index.js";
import type { NewPost, PostItem, PostSlot } from "../modules/posts/index.js";
import type { FollowEdge, FollowSide } from "../modules/profiles/index.js";
import type {
  FollowDelta,
  NewUser,
  ProfileUpdate,
  PublicUser,
  UserCredentials,
  UserSummary,
} from "../modules/users/index.js";

interface StoredUser {
  user: PublicUser;
  passwordHash: string;
}

interface StoredFollow {
  id: string;
  follower: string;
  following: string;
}

interface StoredInvite {
  maxUses: number;
  useCount: number;
  expiresAt: Date | null;
}

const users = new Map<string, StoredUser>();
const invites = new Map<string, StoredInvite>();
const circles = new Map<string, CircleItem>();
const memberships = new Set<string>();
const follows: StoredFollow[] = [];
let followSequence = 0;
const posts = new Map<string, PostItem>();
let postSequence = 0;

export function resetFakeStores(): void {
  users.clear();
  invites.clear();
  circles.clear();
  memberships.clear();
  follows.length = 0;
  followSequence = 0;
  posts.clear();
  postSequence = 0;
}

export function seedFakeCircle(circle: CircleItem): void {
  circles.set(circle.id, { ...circle });
}

export function findFakeCircles(): Promise<CircleItem[]> {
  const list = [...circles.values()].sort((a, b) => {
    const byCategory = a.category.localeCompare(b.category);
    if (byCategory !== 0) {
      return byCategory;
    }
    return a.name.localeCompare(b.name);
  });
  return Promise.resolve(list);
}

export function findFakeCircleBySlug(slug: string): Promise<CircleItem | null> {
  for (const circle of circles.values()) {
    if (circle.slug === slug) {
      return Promise.resolve({ ...circle });
    }
  }
  return Promise.resolve(null);
}

export function findFakeCircleById(id: string): Promise<CircleItem | null> {
  const circle = circles.get(id);
  return Promise.resolve(circle === undefined ? null : { ...circle });
}

export function incrementFakeMemberCount(
  circleId: string,
): Promise<CircleItem | null> {
  const circle = circles.get(circleId);
  if (circle === undefined) {
    return Promise.resolve(null);
  }
  circle.memberCount += 1;
  return Promise.resolve({ ...circle });
}

export function decrementFakeMemberCount(
  circleId: string,
): Promise<CircleItem | null> {
  const circle = circles.get(circleId);
  if (circle === undefined) {
    return Promise.resolve(null);
  }
  circle.memberCount = Math.max(0, circle.memberCount - 1);
  return Promise.resolve({ ...circle });
}

export function isFakeUserMember(
  userId: string,
  circleId: string,
): Promise<boolean> {
  return Promise.resolve(memberships.has(`${userId}:${circleId}`));
}

export function findFakeUserCircleIds(userId: string): Promise<Set<string>> {
  const result = new Set<string>();
  const prefix = `${userId}:`;
  for (const key of memberships) {
    if (key.startsWith(prefix)) {
      result.add(key.slice(prefix.length));
    }
  }
  return Promise.resolve(result);
}

export function insertFakeMembership(
  userId: string,
  circleId: string,
): Promise<boolean> {
  const key = `${userId}:${circleId}`;
  if (memberships.has(key)) {
    return Promise.resolve(false);
  }
  memberships.add(key);
  return Promise.resolve(true);
}

export function deleteFakeMembership(
  userId: string,
  circleId: string,
): Promise<boolean> {
  const key = `${userId}:${circleId}`;
  const deleted = memberships.delete(key);
  return Promise.resolve(deleted);
}

export function seedInvite(
  code: string,
  maxUses: number,
  expiresAt: Date | null,
): void {
  invites.set(code, { maxUses, useCount: 0, expiresAt });
}

export function inviteUseCount(code: string): number {
  const invite = invites.get(code);
  return invite === undefined ? -1 : invite.useCount;
}

export function deleteUserByEmail(email: string): void {
  for (const [id, stored] of users) {
    if (stored.user.email === email) {
      users.delete(id);
    }
  }
}

export function findUserById(id: string): Promise<PublicUser | null> {
  const stored = users.get(id);
  return Promise.resolve(stored === undefined ? null : stored.user);
}

export function findUserByUsername(
  username: string,
): Promise<PublicUser | null> {
  for (const stored of users.values()) {
    if (stored.user.username === username) {
      return Promise.resolve(stored.user);
    }
  }
  return Promise.resolve(null);
}

export function updateUserProfile(
  id: string,
  update: ProfileUpdate,
): Promise<PublicUser | null> {
  const stored = users.get(id);
  if (stored === undefined) {
    return Promise.resolve(null);
  }
  stored.user = { ...stored.user, ...update };
  return Promise.resolve(stored.user);
}

export function findCredentialsByEmail(
  email: string,
): Promise<UserCredentials | null> {
  for (const stored of users.values()) {
    if (stored.user.email === email) {
      return Promise.resolve({
        user: stored.user,
        passwordHash: stored.passwordHash,
      });
    }
  }
  return Promise.resolve(null);
}

export function insertUser(input: NewUser): Promise<PublicUser> {
  for (const stored of users.values()) {
    if (stored.user.email === input.email) {
      return Promise.reject(
        Object.assign(new Error("duplicate"), {
          code: 11000,
          keyPattern: { email: 1 },
        }),
      );
    }
    if (stored.user.username === input.username) {
      return Promise.reject(
        Object.assign(new Error("duplicate"), {
          code: 11000,
          keyPattern: { username: 1 },
        }),
      );
    }
  }
  const id = randomUUID().replaceAll("-", "").slice(0, 24);
  const user: PublicUser = {
    id,
    username: input.username,
    email: input.email,
    displayName: input.displayName,
    bio: "",
    status: "",
    followerCount: 0,
    followingCount: 0,
    createdAt: new Date().toISOString(),
  };
  users.set(id, { user, passwordHash: input.passwordHash });
  return Promise.resolve(user);
}

export function changeFollowCounts(
  followerId: string,
  followingId: string,
  delta: FollowDelta,
): Promise<void> {
  const follower = users.get(followerId);
  const following = users.get(followingId);
  if (follower !== undefined) {
    follower.user = {
      ...follower.user,
      followingCount: Math.max(0, follower.user.followingCount + delta),
    };
  }
  if (following !== undefined) {
    following.user = {
      ...following.user,
      followerCount: Math.max(0, following.user.followerCount + delta),
    };
  }
  return Promise.resolve();
}

export function findUserSummaries(ids: string[]): Promise<UserSummary[]> {
  const summaries: UserSummary[] = [];
  for (const id of ids) {
    const stored = users.get(id);
    if (stored !== undefined) {
      summaries.push({
        id: stored.user.id,
        username: stored.user.username,
        displayName: stored.user.displayName,
      });
    }
  }
  return Promise.resolve(summaries);
}

function findFakeFollowIndex(followerId: string, followingId: string): number {
  return follows.findIndex(
    (entry) => entry.follower === followerId && entry.following === followingId,
  );
}

export function isFakeFollowing(
  followerId: string,
  followingId: string,
): Promise<boolean> {
  return Promise.resolve(findFakeFollowIndex(followerId, followingId) !== -1);
}

export function insertFakeFollow(
  followerId: string,
  followingId: string,
): Promise<boolean> {
  if (findFakeFollowIndex(followerId, followingId) !== -1) {
    return Promise.resolve(false);
  }
  followSequence += 1;
  follows.push({
    id: followSequence.toString(16).padStart(24, "0"),
    follower: followerId,
    following: followingId,
  });
  return Promise.resolve(true);
}

export function deleteFakeFollow(
  followerId: string,
  followingId: string,
): Promise<boolean> {
  const index = findFakeFollowIndex(followerId, followingId);
  if (index === -1) {
    return Promise.resolve(false);
  }
  follows.splice(index, 1);
  return Promise.resolve(true);
}

export function findFakeFollowPage(
  side: FollowSide,
  userId: string,
  limit: number,
  cursor?: string,
): Promise<FollowEdge[]> {
  const matching = follows.filter((entry) => {
    const owner = side === "followers" ? entry.following : entry.follower;
    if (owner !== userId) {
      return false;
    }
    return cursor === undefined || entry.id < cursor;
  });
  const newestFirst = [...matching].sort((a, b) => b.id.localeCompare(a.id));
  const page = newestFirst.slice(0, limit).map((entry) => ({
    id: entry.id,
    userId: side === "followers" ? entry.follower : entry.following,
  }));
  return Promise.resolve(page);
}

export function claimInviteCode(code: string, now: Date): Promise<boolean> {
  const invite = invites.get(code);
  if (invite === undefined) {
    return Promise.resolve(false);
  }
  if (invite.useCount >= invite.maxUses) {
    return Promise.resolve(false);
  }
  if (invite?.expiresAt !== null && invite.expiresAt <= now) {
    return Promise.resolve(false);
  }
  invite.useCount += 1;
  return Promise.resolve(true);
}

export function releaseInviteCode(code: string): Promise<void> {
  const invite = invites.get(code);
  if (invite !== undefined && invite.useCount > 0) {
    invite.useCount -= 1;
  }
  return Promise.resolve();
}

export function insertFakePost(input: NewPost): Promise<PostItem> {
  postSequence += 1;
  const id = postSequence.toString(16).padStart(24, "0");
  const post: PostItem = {
    ...input,
    id,
    likeCount: 0,
    commentCount: 0,
    createdAt: new Date().toISOString(),
  };
  posts.set(id, post);
  return Promise.resolve(post);
}

export function findFakePostById(id: string): Promise<PostItem | null> {
  return Promise.resolve(posts.get(id) ?? null);
}

export function deleteFakePostById(id: string): Promise<boolean> {
  return Promise.resolve(posts.delete(id));
}

export function findFakeCirclePostPage(
  circleId: string,
  limit: number,
  cursor?: string,
): Promise<PostSlot[]> {
  const matching = [...posts.values()].filter(
    (post) =>
      post.circleId === circleId && (cursor === undefined || post.id < cursor),
  );
  const newestFirst = matching.sort((a, b) => b.id.localeCompare(a.id));
  return Promise.resolve(
    newestFirst.slice(0, limit).map((post) => ({ id: post.id, item: post })),
  );
}

export function fakePostCount(): number {
  return posts.size;
}
