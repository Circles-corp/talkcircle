import { RiChat3Line, RiMoreLine, RiPencilLine } from "@remixicon/react";
import type { JSX } from "react";
import { ICON_EDGE } from "../../components/iconEdge.ts";

const BUTTON =
  "inline-flex h-[42px] items-center justify-center gap-2 rounded-[12px] px-4 text-[15px] font-medium disabled:cursor-default";

interface MyProfileActionsProps {
  onEdit: () => void;
}

export function MyProfileActions({
  onEdit,
}: MyProfileActionsProps): JSX.Element {
  return (
    <button
      type="button"
      onClick={onEdit}
      className={`${BUTTON} w-full bg-surface text-ink`}
    >
      <RiPencilLine aria-hidden="true" size={18} className={ICON_EDGE} />
      Edit profile
    </button>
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
