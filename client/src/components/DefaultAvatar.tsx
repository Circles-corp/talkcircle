import type { JSX } from "react";
import silhouetteUrl from "../assets/default-avatar.svg";
import { avatarLookFor } from "../lib/avatarLook.ts";

const DEFAULT_SIZE_CLASS = "size-8";

interface DefaultAvatarProps {
  seed: string;
  className?: string;
}

export function DefaultAvatar({
  seed,
  className = DEFAULT_SIZE_CLASS,
}: DefaultAvatarProps): JSX.Element {
  const look = avatarLookFor(seed);
  const mask = `url("${silhouetteUrl}") center / contain no-repeat`;
  const flip = look.mirrored ? "-scale-x-100" : "";

  return (
    <span
      aria-hidden="true"
      data-testid="default-avatar"
      data-mirrored={look.mirrored ? "true" : "false"}
      className={`inline-block shrink-0 overflow-hidden rounded-full ${look.backgroundClass} ${className}`}
    >
      <span
        className={`block size-full ${look.figureClass} ${flip}`}
        style={{ mask, WebkitMask: mask }}
      />
    </span>
  );
}
