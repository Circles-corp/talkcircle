export const ROUTES = {
  landing: "/",
  login: "/login",
  signup: "/signup",
  home: "/home",
  explore: "/explore",
  create: "/create",
  live: "/live",
  chats: "/chats",
  profile: "/profile",
  settings: "/settings",
  userProfile: "/u/:username",
  search: "/search",
  circle: "/c/:slug",
} as const;

export function circlePath(slug: string): string {
  return `/c/${encodeURIComponent(slug)}`;
}
