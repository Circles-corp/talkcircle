import type { UserProfile, UserSummary } from "../users/index.js";

export interface ProfileView extends UserProfile {
  isFollowing: boolean;
}

export type FollowSide = "followers" | "following";

export interface FollowEdge {
  id: string;
  userId: string;
}

export interface FollowListPage {
  items: UserSummary[];
  nextCursor: string | null;
}
