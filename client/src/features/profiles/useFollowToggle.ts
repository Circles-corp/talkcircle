import { useRef, useState } from "react";
import { useSetFollowMutation } from "../../app/api.ts";
import type { ProfileView } from "../../types/profile.ts";

export interface FollowToggle {
  isFollowing: boolean;
  followerCount: number;
  error: string | null;
  toggle: () => void;
}

function failureMessage(follow: boolean): string {
  return follow
    ? "Couldn't follow. Try again."
    : "Couldn't unfollow. Try again.";
}

function countWithChoice(profile: ProfileView, choice: boolean | null): number {
  if (choice === null || choice === profile.isFollowing) {
    return profile.followerCount;
  }
  return Math.max(0, profile.followerCount + (choice ? 1 : -1));
}

export function useFollowToggle(profile: ProfileView): FollowToggle {
  const [setFollow] = useSetFollowMutation();
  const isSending = useRef(false);
  const queuedChoice = useRef<boolean | null>(null);
  const [queued, setQueued] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { username } = profile;

  async function send(follow: boolean): Promise<void> {
    isSending.current = true;
    let settled: boolean | null = null;
    try {
      const result = await setFollow({ username, follow }).unwrap();
      settled = result.profile.isFollowing;
    } catch {
      setError(failureMessage(follow));
    }
    isSending.current = false;
    const next = queuedChoice.current;
    queuedChoice.current = null;
    setQueued(null);
    if (settled !== null && next !== null && next !== settled) {
      void send(next);
    }
  }

  function toggle(): void {
    const current = queuedChoice.current ?? profile.isFollowing;
    const next = !current;
    setError(null);
    if (isSending.current) {
      queuedChoice.current = next;
      setQueued(next);
      return;
    }
    void send(next);
  }

  return {
    isFollowing: queued ?? profile.isFollowing,
    followerCount: countWithChoice(profile, queued),
    error,
    toggle,
  };
}
