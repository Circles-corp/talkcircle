import {
  RiBookmarkLine,
  RiChat3Line,
  RiMoreLine,
  RiPencilLine,
} from "@remixicon/react";
import type { JSX } from "react";

const BUTTON =
  "inline-flex h-[42px] items-center justify-center gap-2 rounded-[12px] px-4 text-[15px] font-medium disabled:cursor-default";

export function MyProfileActions(): JSX.Element {
  return (
    <div className="flex gap-2">
      <button
        type="button"
        disabled
        className={`${BUTTON} flex-1 bg-tagin text-white`}
      >
        <RiPencilLine aria-hidden="true" size={18} />
        Edit profile
      </button>
      <button
        type="button"
        disabled
        className={`${BUTTON} bg-surface text-ink`}
      >
        <RiBookmarkLine aria-hidden="true" size={18} />
        Saved
      </button>
    </div>
  );
}

interface OtherProfileActionsProps {
  isFollowing: boolean;
  error: string | null;
  onToggleFollow: () => void;
}

export function OtherProfileActions({
  isFollowing,
  error,
  onToggleFollow,
}: OtherProfileActionsProps): JSX.Element {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onToggleFollow}
          className={
            isFollowing
              ? `${BUTTON} flex-1 bg-surface text-ink`
              : `${BUTTON} flex-1 bg-tagin text-white`
          }
        >
          {isFollowing ? "Following" : "Follow"}
        </button>
        <button
          type="button"
          disabled
          className={`${BUTTON} bg-surface text-ink`}
        >
          <RiChat3Line aria-hidden="true" size={18} />
          Message
        </button>
        <button
          type="button"
          disabled
          aria-label="More"
          className={`${BUTTON} w-[42px] bg-surface px-0 text-ink`}
        >
          <RiMoreLine aria-hidden="true" size={18} />
        </button>
      </div>
      {error === null ? null : (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
