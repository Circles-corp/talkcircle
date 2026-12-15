const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;
const COUNT_FORMAT = new Intl.NumberFormat("en");
const MEMBER_SINCE_FORMAT = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function normalizeUsername(raw: string): string | null {
  const username = raw.trim().toLowerCase();
  return USERNAME_PATTERN.test(username) ? username : null;
}

export function formatCount(count: number): string {
  return COUNT_FORMAT.format(Math.max(0, count));
}

export function followerLabel(count: number): string {
  return count === 1 ? "follower" : "followers";
}

export function formatMemberSince(createdAt: string): string | null {
  const time = Date.parse(createdAt);
  if (Number.isNaN(time)) {
    return null;
  }
  return MEMBER_SINCE_FORMAT.format(time);
}
