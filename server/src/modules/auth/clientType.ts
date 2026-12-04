import type { Request } from "express";

export const CLIENT_HEADER = "X-Client";
const APP_CLIENT = "app";

export function isAppClient(req: Request): boolean {
  const value = req.get(CLIENT_HEADER);
  if (value === undefined) {
    return false;
  }
  return value.trim().toLowerCase() === APP_CLIENT;
}
