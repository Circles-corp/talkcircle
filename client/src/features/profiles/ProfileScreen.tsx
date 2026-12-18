import {
  RiAddCircleLine,
  RiArrowDownSLine,
  RiBookmarkLine,
  RiBookOpenLine,
  RiImageLine,
  RiLockLine,
  RiPriceTag3Line,
  RiProfileLine,
  RiSettings3Line,
  RiShareForwardLine,
  RiUser3Line,
  type RemixiconComponentType,
} from "@remixicon/react";
import { useState, type JSX, type ReactNode } from "react";
import { Link } from "react-router";
import { ROUTES } from "../../app/routes.ts";
import type { PublicCircle } from "../../types/circle.ts";
import type { ProfileView } from "../../types/profile.ts";
import { PostToCard } from "./PostToCard.tsx";
import { CirclesCard, FriendsCard } from "./ProfileCards.tsx";
import {
  followerLabel,
  formatCount,
  formatMemberSince,
} from "./profileFormat.ts";
import { ICON_EDGE } from "../../components/iconEdge.ts";

type ProfileTab = "main" | "posts" | "diary" | "saved";

interface TabItem {
  id: ProfileTab;
  label: string;
  icon: RemixiconComponentType;
  ownerOnly: boolean;
}

const TABS: readonly TabItem[] = [
  { id: "main", label: "Main", icon: RiProfileLine, ownerOnly: false },
  { id: "posts", label: "Posts", icon: RiImageLine, ownerOnly: false },
  { id: "diary", label: "Diary", icon: RiBookOpenLine, ownerOnly: false },
  { id: "saved", label: "Saved", icon: RiBookmarkLine, ownerOnly: true },
];

const EMPTY_TAB_TEXT: Readonly<Record<Exclude<ProfileTab, "main">, string>> = {
  posts: "No posts yet.",
  diary: "No diary entries yet.",
  saved: "Nothing saved yet. Tap the bookmark on any pin.",
};

const BANNER =
  "relative -mx-4 -mt-4 h-55 bg-[linear-gradient(135deg,#e9dcc6_0%,#c98b5a_100%)]";

const BANNER_BUTTON =
  "flex size-8 items-center justify-center rounded-full bg-white/75 text-[#0e0e12] disabled:cursor-default";

const BUBBLE =
  "flex w-full items-center gap-2 rounded-full border border-line bg-canvas px-2 py-[4px] text-start text-[13px] break-words";

interface StatusBubbleProps {
  status: string;
  isMine: boolean;
  onEdit?: () => void;
}

function StatusBubble({
  status,
  isMine,
  onEdit,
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
        className="absolute -top-3.5 left-1.5 size-3 rounded-full border border-line border-b-transparent bg-canvas"
      />
      {isMine ? (
        <button
          type="button"
          disabled={onEdit === undefined}
          onClick={onEdit}
          className={`${BUBBLE} disabled:cursor-default ${status === "" ? "text-ink-muted italic" : "text-ink"}`}
        >
          {status === "" ? (
            <>
              <RiAddCircleLine
                aria-hidden="true"
                size={16}
                className={`shrink-0 ${ICON_EDGE}`}
              />
              What are you watching or reading today?
            </>
          ) : (
            <>
              <span className="sr-only">Status:</span> {status}
            </>
          )}
        </button>
      ) : (
        <p className={`${BUBBLE} text-ink`}>
          <span className="sr-only">Status:</span> {status}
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
  joinedCircles?: readonly PublicCircle[];
  onEditStatus?: () => void;
}

export function ProfileScreen({
  profile,
  followerCount,
  isMine,
  actions,
  topLeft,
  joinedCircles,
  onEditStatus,
}: ProfileScreenProps): JSX.Element {
  const [tab, setTab] = useState<ProfileTab>("main");
  const status = profile.status.trim();
  const bio = profile.bio.trim();
  const memberSince = formatMemberSince(profile.createdAt);
  const tabs = TABS.filter((item) => isMine || !item.ownerOnly);
  const firstCircle = joinedCircles?.[0];

  return (
    <article className="flex flex-col">
      <div className={BANNER}>
        {topLeft}
        <div className="absolute top-3 right-3 flex gap-2">
          <button
            type="button"
            disabled
            aria-label="Share"
            className={BANNER_BUTTON}
          >
            <RiShareForwardLine
              aria-hidden="true"
              size={18}
              className={ICON_EDGE}
            />
          </button>
          {isMine ? (
            <Link
              to={ROUTES.settings}
              aria-label="Settings"
              className={BANNER_BUTTON}
            >
              <RiSettings3Line
                aria-hidden="true"
                size={18}
                className={ICON_EDGE}
              />
            </Link>
          ) : null}
        </div>
      </div>
      <div className="relative z-10 -mt-[58px] flex items-end gap-2.5">
        <div
          aria-hidden="true"
          className="flex size-[116px] shrink-0 items-center justify-center rounded-full border-[6px] border-canvas bg-surface text-icon-muted"
        >
          <RiUser3Line size={48} />
        </div>
        <StatusBubble status={status} isMine={isMine} onEdit={onEditStatus} />
      </div>

      <div className="flex flex-col gap-3 pt-3">
        <div>
          <h1 className="flex items-center gap-1.5 text-[22px] leading-tight font-medium">
            {profile.displayName}
            {isMine ? (
              <RiArrowDownSLine
                aria-hidden="true"
                size={18}
                className={`text-ink-muted ${ICON_EDGE}`}
              />
            ) : null}
          </h1>
          <div className="flex flex-wrap items-center gap-1.5 text-sm text-ink">
            <span>@{profile.username}</span>
            {firstCircle === undefined ? null : (
              <span className="max-w-full truncate rounded-lg bg-surface px-2 py-[3px] text-xs">
                {firstCircle.name}
              </span>
            )}
          </div>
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

      {isMine ? <PostToCard /> : null}

      <div
        role="tablist"
        aria-label="Profile sections"
        className="mt-[18px] flex border-b border-line"
      >
        {tabs.map((item) => {
          const isSelected = item.id === tab;
          const Icon = item.icon;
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
              className={`relative flex flex-1 flex-col items-center gap-[3px] pt-2 pb-2.5 text-[11px] ${isSelected ? "text-ink" : "text-ink-muted"}`}
            >
              <Icon aria-hidden="true" size={18} className={ICON_EDGE} />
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
            {joinedCircles === undefined ? null : (
              <CirclesCard circles={joinedCircles} />
            )}
            <FriendsCard isMine={isMine} />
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
                  <RiPriceTag3Line
                    aria-hidden="true"
                    size={16}
                    className={ICON_EDGE}
                  />
                  {memberSince}
                </p>
              </section>
            )}
          </>
        ) : (
          <>
            {tab === "saved" ? (
              <p className="flex items-center justify-center gap-1.5 text-xs text-ink-muted">
                <RiLockLine
                  aria-hidden="true"
                  size={14}
                  className={ICON_EDGE}
                />
                Only you can see what you save.
              </p>
            ) : null}
            <p className="py-6 text-center text-[13px] text-ink-muted">
              {EMPTY_TAB_TEXT[tab]}
            </p>
          </>
        )}
      </div>
    </article>
  );
}
