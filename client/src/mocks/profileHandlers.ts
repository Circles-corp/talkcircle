import { delay, http, HttpResponse } from "msw";
import { isRecord } from "../lib/isRecord.ts";
import type { PublicUser } from "../types/auth.ts";
import {
  PROFILE_LIMITS,
  type FollowListPage,
  type FollowSide,
  type ProfileView,
  type UserProfile,
} from "../types/profile.ts";
import {
  getMockSessionUser,
  listMockUsers,
  saveMockUser,
} from "./authHandlers.ts";

const API = "/api/v1";
const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;
const CURSOR_PATTERN = /^[0-9]+$/;
const FOLLOW_LIST_DEFAULT = 20;
const FOLLOW_LIST_MAX = 50;
const FAN_COUNT = 24;
const FANS_JOHNNYMAX_FOLLOWS = 9;
const PROFILE_KEYS = ["displayName", "bio", "status"] as const;

interface FollowEdge {
  id: number;
  followerId: string;
  followingId: string;
}

interface UserParams {
  username: string;
}

type ProfileKey = (typeof PROFILE_KEYS)[number];

function createFans(count: number): UserProfile[] {
  const fans: UserProfile[] = [];
  for (let number = 1; number <= count; number += 1) {
    const label = String(number).padStart(2, "0");
    fans.push({
      id: `user-fan-${label}`,
      username: `fan_${label}`,
      displayName: `Fan ${label}`,
      bio: "",
      status: "",
      followerCount: 0,
      followingCount: 0,
      createdAt: "2026-11-15T09:00:00.000Z",
    });
  }
  return fans;
}

const fans: UserProfile[] = createFans(FAN_COUNT);
const edges: FollowEdge[] = [];
let nextEdgeId = 1;

function addEdge(followerId: string, followingId: string): void {
  edges.push({ id: nextEdgeId, followerId, followingId });
  nextEdgeId += 1;
}

function seedEdges(): void {
  addEdge("user-demo", "user-johnnymax");
  addEdge("user-johnnymax", "user-demo");
  fans.forEach((fan, index) => {
    addEdge(fan.id, "user-johnnymax");
    if (index < FANS_JOHNNYMAX_FOLLOWS) {
      addEdge("user-johnnymax", fan.id);
    }
  });
}

seedEdges();

function errorResponse(
  status: number,
  code: string,
  message: string,
): Response {
  return HttpResponse.json({ error: { code, message } }, { status });
}

function unauthorized(): Response {
  return errorResponse(401, "UNAUTHORIZED", "AUthentication required");
}

function invalidRequest(): Response {
  return errorResponse(400, "VALIDATION_ERROR", "Invalid request data");
}

function toBaseProfile(user: PublicUser): UserProfile {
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

function allProfiles(): UserProfile[] {
  return [...listMockUsers().map(toBaseProfile), ...fans];
}

function findProfile(username: string): UserProfile | undefined {
  return allProfiles().find((profile) => profile.username === username);
}

function countFollowers(userId: string): number {
  return edges.filter((edge) => edge.followingId === userId).length;
}

function countFollowing(userId: string): number {
  return edges.filter((edge) => edge.followerId === userId).length;
}

function findEdgeIndex(followerId: string, followingId: string): number {
  return edges.findIndex(
    (edge) =>
      edge.followerId === followerId && edge.followingId === followingId,
  );
}

function toView(profile: UserProfile, viewerId: string): ProfileView {
  return {
    ...profile,
    followerCount: countFollowers(profile.id),
    followingCount: countFollowing(profile.id),
    isFollowing: findEdgeIndex(viewerId, profile.id) !== -1,
  };
}

function syncAccountCounts(): void {
  for (const user of listMockUsers()) {
    saveMockUser({
      ...user,
      followerCount: countFollowers(user.id),
      followingCount: countFollowing(user.id),
    });
  }
}

async function readBody(
  request: Request,
): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    return isRecord(body) ? body : null;
  } catch {
    return null;
  }
}

function isProfileKey(key: string): key is ProfileKey {
  return PROFILE_KEYS.some((allowed) => allowed === key);
}

function readChanges(
  body: Record<string, unknown>,
): Partial<Record<ProfileKey, string>> | null {
  const changes: Partial<Record<ProfileKey, string>> = {};
  for (const [key, value] of Object.entries(body)) {
    if (!isProfileKey(key) || typeof value !== "string") {
      return null;
    }
    const trimmed = value.trim();
    if (trimmed.length > PROFILE_LIMITS[key]) {
      return null;
    }
    if (key === "displayName" && trimmed.length === 0) {
      return null;
    }
    changes[key] = trimmed;
  }
  return changes;
}

async function getProfile(username: string): Promise<Response> {
  await delay(350);
  const viewer = getMockSessionUser();
  if (viewer === null) {
    return unauthorized();
  }
  if (!USERNAME_PATTERN.test(username)) {
    return invalidRequest();
  }
  const profile = findProfile(username);
  if (profile === undefined) {
    return errorResponse(404, "NOT_FOUND", "No one has that username.");
  }
  return HttpResponse.json({ profile: toView(profile, viewer.id) });
}

async function updateMyProfile(request: Request): Promise<Response> {
  await delay(500);
  const viewer = getMockSessionUser();
  if (viewer === null) {
    return unauthorized();
  }
  const body = await readBody(request);
  if (body === null) {
    return errorResponse(400, "INVALID_JSON", "Request body is not valid JSON");
  }
  const changes = readChanges(body);
  if (changes === null) {
    return invalidRequest();
  }
  if (Object.keys(changes).length === 0) {
    return errorResponse(
      400,
      "BAD_REQUEST",
      "Send a display name, a bio or a status to change.",
    );
  }
  const updated: PublicUser = { ...viewer, ...changes };
  saveMockUser(updated);
  return HttpResponse.json({ user: updated });
}

async function setFollow(username: string, follow: boolean): Promise<Response> {
  await delay(300);
  const viewer = getMockSessionUser();
  if (viewer === null) {
    return unauthorized();
  }
  if (!USERNAME_PATTERN.test(username)) {
    return invalidRequest();
  }
  const target = findProfile(username);
  if (target === undefined) {
    return errorResponse(404, "NOT_FOUND", "No one has that username.");
  }
  if (target.id === viewer.id) {
    return errorResponse(
      400,
      "CANNOT_FOLLOW_SELF",
      "You can't follow yourself.",
    );
  }
  const index = findEdgeIndex(viewer.id, target.id);
  if (follow && index === -1) {
    addEdge(viewer.id, target.id);
  }
  if (!follow && index !== -1) {
    edges.splice(index, 1);
  }
  syncAccountCounts();
  return HttpResponse.json({ profile: toView(target, viewer.id) });
}

function readLimit(url: URL): number | null {
  const raw = url.searchParams.get("limit");
  if (raw === null) {
    return FOLLOW_LIST_DEFAULT;
  }
  const limit = Number(raw);
  if (!Number.isInteger(limit) || limit < 1 || limit > FOLLOW_LIST_MAX) {
    return null;
  }
  return limit;
}

async function listFollows(
  request: Request,
  username: string,
  side: FollowSide,
): Promise<Response> {
  await delay(450);
  if (getMockSessionUser() === null) {
    return unauthorized();
  }
  const url = new URL(request.url);
  const limit = readLimit(url);
  const cursor = url.searchParams.get("cursor");
  if (
    !USERNAME_PATTERN.test(username) ||
    limit === null ||
    (cursor !== null && !CURSOR_PATTERN.test(cursor))
  ) {
    return invalidRequest();
  }
  const owner = findProfile(username);
  if (owner === undefined) {
    return errorResponse(404, "NOT_FOUND", "No one has that username.");
  }
  const before = cursor === null ? Number.POSITIVE_INFINITY : Number(cursor);
  const matching = edges
    .filter((edge) =>
      side === "followers"
        ? edge.followingId === owner.id
        : edge.followerId === owner.id,
    )
    .filter((edge) => edge.id < before)
    .sort((first, second) => second.id - first.id)
    .slice(0, limit + 1);
  const hasMore = matching.length > limit;
  const pageEdges = hasMore ? matching.slice(0, limit) : matching;
  const profiles = allProfiles();
  const items = pageEdges.flatMap((edge) => {
    const otherId = side === "followers" ? edge.followerId : edge.followingId;
    const other = profiles.find((profile) => profile.id === otherId);
    return other === undefined
      ? []
      : [
          {
            id: other.id,
            username: other.username,
            displayName: other.displayName,
          },
        ];
  });
  const lastEdge = pageEdges.at(-1);
  const page: FollowListPage = {
    items,
    nextCursor: hasMore && lastEdge !== undefined ? String(lastEdge.id) : null,
  };
  return HttpResponse.json(page);
}

export const profileHandlers = [
  http.patch(`${API}/users/me`, ({ request }) => updateMyProfile(request)),
  http.get<UserParams>(`${API}/users/:username`, ({ params }) =>
    getProfile(params.username),
  ),
  http.post<UserParams>(`${API}/users/:username/follow`, ({ params }) =>
    setFollow(params.username, true),
  ),
  http.delete<UserParams>(`${API}/users/:username/follow`, ({ params }) =>
    setFollow(params.username, false),
  ),
  http.get<UserParams>(
    `${API}/users/:username/followers`,
    ({ request, params }) => listFollows(request, params.username, "followers"),
  ),
  http.get<UserParams>(
    `${API}/users/:username/following`,
    ({ request, params }) => listFollows(request, params.username, "following"),
  ),
];
