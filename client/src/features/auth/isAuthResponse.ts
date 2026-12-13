import { isRecord } from "../../lib/isRecord.ts";
import type { PublicUser } from "../../types/auth.ts";

function readString(
  record: Record<string, unknown>,
  key: string,
): string | null {
  const value = record[key];
  return typeof value === "string" ? value : null;
}

function readNumber(
  record: Record<string, unknown>,
  key: string,
): number | null {
  const value = record[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readStatus(record: Record<string, unknown>): string | null {
  const value = record.status;
  if (value === undefined) {
    return "";
  }
  return typeof value === "string" ? value : null;
}

export function parsePublicUser(value: unknown): PublicUser | null {
  if (!isRecord(value)) {
    return null;
  }
  const id = readString(value, "id");
  const username = readString(value, "username");
  const email = readString(value, "email");
  const displayName = readString(value, "displayName");
  const bio = readString(value, "bio");
  const status = readStatus(value);
  const createdAt = readString(value, "createdAt");
  const followerCount = readNumber(value, "followerCount");
  const followingCount = readNumber(value, "followingCount");
  if (
    id === null ||
    username === null ||
    email === null ||
    displayName === null ||
    bio === null ||
    status === null ||
    createdAt === null ||
    followerCount === null ||
    followingCount === null
  ) {
    return null;
  }
  return {
    id,
    username,
    email,
    displayName,
    bio,
    status,
    followerCount,
    followingCount,
    createdAt,
  };
}

export function parseAuthUser(value: unknown): PublicUser | null {
  if (!isRecord(value)) {
    return null;
  }
  return parsePublicUser(value.user);
}
