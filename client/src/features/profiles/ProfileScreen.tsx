import {
  RiAddCircleLine,
  RiArrowDownSLine,
  RiPriceTag3Line,
  RiSettings3Line,
  RiShareForwardLine,
  RiUser3Line,
} from "@remixicon/react";
import { useState, type JSX, type ReactNode } from "react";
import { Link } from "react-router";
import { ROUTES } from "../../app/routes.ts";
import type { ProfileView } from "../../types/profile.ts";
import {
  followerLabel,
  formatCount,
  formatMemberSince,
} from "./profileFormat.ts";

type ProfileTab = "main" | "posts" | "diary";

interface TabItem {
  id: ProfileTab;
  label: string;
}

const TABS: readonly TabItem[] = [
  { id: "main", label: "Main" },
  { id: "posts", label: "Posts" },
  { id: "diary", label: "Diary" },
];

const BANNER_BUTTON =
  "flex size-8 items-center justify-center rounded-full bg-white/75 text-[#0e0e12] disabled:cursor-default";

const BUBBLE =
  "flex w-full items-center gap-2 rounded-full border border-line bg-canvas px-3 py-[9px] text-start text-[13px] break-words";

interface StatusBubbleProps {
  status: string;
  isMine: boolean;
}

function StatusBubble({
  status,
  isMine,
}: StatusBubbleProps): JSX.Element | null {
  if (status === "" && !isMine) {
    return null;
  }

  return (
    <div className="relative mb-11 min-w-0 flex-1">
      <span
        aria-hidden="true"
        className="absolute -top-3.5 -left-2.5 size-2.5 rounded-full border border-line bg-canvas"
      />
      <span
        aria-hidden="true"
        className="absolute -top-3.5 left-1.5 size-4 rounded-full border border-line border-b-transparent bg-canvas"
      />
      {status === "" ? (
        <button
          type="button"
          disabled
          className={`${BUBBLE} text-ink-muted italic disabled:cursor-default`}
        >
          <RiAddCircleLine aria-hidden="true" size={16} className="shrink-0" />
          What are you watching or reading today?
        </button>
      ) : (
        <p className={`${BUBBLE} text-ink`}>
          <span className="sr-only">Status: </span>
          {status}
        </p>
      )}
    </div>
  );
}

interface ProfileScreenProps {
  profile: ProfileView;
  followerCount: number;
  isMine: boolean;
  actions: ReactNode;
  topLeft?: ReactNode;
}

export function ProfileScreen({
  profile,
  followerCount,
  isMine,
  actions,
  topLeft,
}: ProfileScreenProps): JSX.Element {
  const [tab, setTab] = useState<ProfileTab>("main");
  const status = profile.status.trim();
  const bio = profile.bio.trim();
  const memberSince = formatMemberSince(profile.createdAt);

  return (
    <article className="flex flex-col">
      <div className="relative -mx-4 -mt-4 h-55 bg-tagin">
        {topLeft}
        <div className="absolute top-3 right-3 flex gap-2">
          <button
            type="button"
            disabled
            aria-label="Share"
            className={BANNER_BUTTON}
          >
            <RiShareForwardLine aria-hidden="true" size={18} />
          </button>
          {isMine ? (
            <Link
              to={ROUTES.settings}
              aria-label="Settings"
              className={BANNER_BUTTON}
            >
              <RiSettings3Line aria-hidden="true" size={18} />
            </Link>
          ) : null}
        </div>
      </div>
      <div className="relative z-10 -mt-[58px] flex items-end gap-2.5">
        <div
          aria-hidden="true"
          className="flex size-[116px] shrink-0 items-center justify-center rounded-full border-[6px] border-canvas bg-surface text-icon-muted"
        >
          <RiUser3Line size={54} />
        </div>
        <StatusBubble status={status} isMine={isMine} />
      </div>

      <div className="flex flex-col gap-3 pt-3">
        <div>
          <h1 className="flex items-center gap-1.5 text-[22px] leading-tight font-medium">
            {profile.displayName}
            {isMine ? (
              <RiArrowDownSLine
                aria-hidden="true"
                size={18}
                className="text-ink-muted"
              />
            ) : null}
          </h1>
          <p className="text-sm text-ink">@{profile.username}</p>
        </div>
        <div className="flex gap-[18px] text-[13px] text-ink-muted">
          <p>
            <span className="font-semibold text-ink">
              {formatCount(followerCount)}
            </span>{" "}
            {followerLabel(followerCount)}
          </p>
          <p>
            <span className="font-semibold text-ink">
              {formatCount(profile.followingCount)}
            </span>{" "}
            following
          </p>
        </div>
        {actions}
      </div>

      <div
        role="tablist"
        aria-label="Profile sections"
        className="mt-[18px] flex border-b border-line"
      >
        {TABS.map((item) => {
          const isSelected = item.id === tab;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`profile-tab-${item.id}`}
              aria-selected={isSelected}
              aria-controls="profile-panel"
              onClick={() => {
                setTab(item.id);
              }}
              className={`relative flex-1 pt-2.5 pb-3 text-[13px] ${isSelected ? "text-ink" : "text-ink-muted"}`}
            >
              {item.label}
              {isSelected ? (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-[22%] -bottom-px h-[3px] rounded-[3px] bg-tagin"
                />
              ) : null}
            </button>
          );
        })}
      </div>

      <div
        id="profile-panel"
        role="tabpanel"
        aria-labelledby={`profile-tab-${tab}`}
        className="flex flex-col gap-[18px] py-4"
      >
        {tab === "main" ? (
          <>
            {bio === "" ? null : (
              <section>
                <h2 className="mb-1.5 text-[13px] font-medium">Bio</h2>
                <p className="text-sm leading-normal break-words whitespace-pre-line">
                  {bio}
                </p>
              </section>
            )}
            {memberSince === null ? null : (
              <section>
                <h2 className="mb-1.5 text-[13px] font-medium">Member since</h2>
                <p className="flex items-center gap-2 text-sm text-ink-muted">
                  <RiPriceTag3Line aria-hidden="true" size={16} />
                  {memberSince}
                </p>
              </section>
            )}
          </>
        ) : (
          <p className="py-6 text-center text-[13px] text-ink-muted">
            {tab === "posts" ? "No posts yet." : "No diary entries yet."}
          </p>
        )}
      </div>
    </article>
  );
}
