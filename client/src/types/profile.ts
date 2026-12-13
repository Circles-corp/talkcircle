import type { PublicUser } from "./auth.ts";

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  bio: string;
  status: string;
  followerCount: number;
  followingCount: number;
  createdAt: string;
}

export interface ProfileView extends UserProfile {
  isFollowing: boolean;
}

export interface ProfileResponse {
  profile: ProfileView;
}

export interface ProfileUpdate {
  displayName?: string;
  bio?: string;
  status?: string;
}

export interface UpdateProfileResponse {
  user: PublicUser;
}

export interface UserSummary {
  id: string;
  username: string;
  displayName: string;
}

export type FollowSide = "followers" | "following";

export interface FollowListArgs {
  username: string;
  side: FollowSide;
}

export interface FollowListPage {
  items: UserSummary[];
  nextCursor: string | null;
}

export interface SetFollowArgs {
  username: string;
  follow: boolean;
}

export const PROFILE_LIMITS = {
  displayName: 50,
  bio: 160,
  status: 60,
} as const;

export const FOLLOW_PAGE_SIZE = 20;
