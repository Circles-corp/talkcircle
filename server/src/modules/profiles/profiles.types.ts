import type { UserProfile } from "../users/index.js";

export interface ProfileView extends UserProfile {
  isFollowing: boolean;
}
