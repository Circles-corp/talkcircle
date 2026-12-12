export interface PublicUser {
  id: string;
  username: string;
  email: string;
  displayName: string;
  bio: string;
  status: string;
  followerCount: number;
  followingCount: number;
  createdAt: string;
}

export interface NewUser {
  username: string;
  email: string;
  passwordHash: string;
  displayName: string;
}

export interface UserCredentials {
  user: PublicUser;
  passwordHash: string;
}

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

export interface UserSummary {
  id: string;
  username: string;
  displayName: string;
}

export interface ProfileUpdate {
  displayName?: string;
  bio?: string;
  status?: string;
}

export type FollowDelta = 1 | -1;

export type DuplicateUserField = "email" | "username";
