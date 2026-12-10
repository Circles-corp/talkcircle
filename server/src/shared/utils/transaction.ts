import mongoose from "mongoose";
import { isDBConnected } from "../config/db.js";

export function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

function isTransactionsUnsupportedError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }
  if ("code" in error && error.code === 20) {
    return true;
  }
  if ("message" in error && typeof error.message === "string") {
    return (
      error.message.includes("Transaction numbers are only allowed") ||
      error.message.includes("does not support retryable writes")
    );
  }
  return false;
}

export async function runInTransaction<T>(
  work: (session?: mongoose.ClientSession) => Promise<T>,
): Promise<T> {
  if (!isDBConnected()) {
    return work(undefined);
  }

  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(() => work(session));
  } catch (error) {
    if (isTransactionsUnsupportedError(error)) {
      return work(undefined);
    }
    throw error;
  } finally {
    await session.endSession();
  }
}
