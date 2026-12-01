import { isRecord } from "../../lib/isRecord.ts";

export interface FromState {
  from: string;
}

export function readFromPath(state: unknown): string | null {
  if (!isRecord(state) || typeof state.from !== "string") {
    return null;
  }
  const { from } = state;
  if (!from.startsWith("/") || from.startsWith("//")) {
    return null;
  }
  return from;
}
