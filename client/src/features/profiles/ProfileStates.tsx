import { RiArrowLeftLine, RiArrowLeftSLine } from "@remixicon/react";
import type { JSX } from "react";
import { Link } from "react-router";
import { ROUTES } from "../../app/routes.ts";
import { ICON_EDGE } from "../../components/iconEdge.ts";

interface BackButtonProps {
  onBack: () => void;
}

export function BannerBackButton({ onBack }: BackButtonProps): JSX.Element {
  return (
    <button
      type="button"
      onClick={onBack}
      aria-label="Back"
      className="absolute top-3.5 left-3.5 flex h-[38px] items-center rounded-[12px] bg-black/40 px-2.5 text-white"
    >
      <RiArrowLeftSLine aria-hidden="true" size={20} className={ICON_EDGE} />
    </button>
  );
}

export function ProfileLoading(): JSX.Element {
  return (
    <div role="status" aria-label="Loading profile" className="flex flex-col">
      <div className="-mx-4 -mt-4 h-55 bg-surface motion-safe:animate-pulse" />
      <div className="-mt-[58px] size-[116px] rounded-full border-[6px] border-canvas bg-surface" />
      <div className="mt-3 h-6 w-40 rounded-lg bg-surface motion-safe:animate-pulse" />
      <div className="mt-2 h-4 w-4 rounded-lg bg-surface motion-safe:animate-pulse" />
      <div className="mt-4 h-[42px] rounded-[12px] bg-surface motion-safe:animate-pulse" />
    </div>
  );
}

export function ProfileNotFound({ onBack }: BackButtonProps): JSX.Element {
  return (
    <div className="flex flex-col items-start gap-4">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back"
        className="flex size-11 items-center justify-center rounded-full bg-surface text-ink"
      >
        <RiArrowLeftLine aria-hidden="true" size={20} className={ICON_EDGE} />
      </button>
      <h1 className="text-2xl font-medium">Profile not found</h1>
      <p className="text-ink-muted">
        No one has that username, or the link is wrong.
      </p>
      <Link
        to={ROUTES.explore}
        className="flex min-h-11 items-center rounded-full bg-accent px-5 font-medium text-on-accent"
      >
        Explore circles
      </Link>
    </div>
  );
}

interface ProfileLoadErrorProps {
  isRetrying: boolean;
  onRetry: () => void;
}

export function ProfileLoadError({
  isRetrying,
  onRetry,
}: ProfileLoadErrorProps): JSX.Element {
  return (
    <div className="flex flex-col items-start gap-3 rounded-card bg-surface p-5">
      <h1 className="text-lg font-medium">Couldn't load this profile</h1>
      <p className="text-sm text-ink-muted">
        Check your connection and try again.
      </p>
      <button
        type="button"
        disabled={isRetrying}
        onClick={onRetry}
        className="min-h-11 rounded-full bg-accent px-5 font-medium text-on-accent disabled:opacity-60"
      >
        {isRetrying ? "Retrying..." : "Try again"}
      </button>
    </div>
  );
}
