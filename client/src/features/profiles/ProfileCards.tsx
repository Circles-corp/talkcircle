import { RiArrowRightSLine } from "@remixicon/react";
import type { JSX } from "react";
import { Link } from "react-router";
import { circlePath } from "../../app/routes.ts";
import { ICON_EDGE } from "../../components/iconEdge.ts";
import type { PublicCircle } from "../../types/circle.ts";
import { CATEGORY_STYLE } from "../events/categoryStyle.ts";

const CARD = "rounded-[20px] bg-surface px-4 py-3.5";

interface CirclesCardProps {
  circles: readonly PublicCircle[];
}

export function CirclesCard({ circles }: CirclesCardProps): JSX.Element {
  return (
    <section
      aria-labelledby="profile-circles"
      className={`flex flex-col gap-2.5 ${CARD}`}
    >
      <h2 id="profile-circles" className="mb-1.5 text-[13px] font-medium">
        Circles
      </h2>
      {circles.length === 0 ? (
        <p className="text-[13px] text-ink-muted">No circles yet</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {circles.map((circle) => (
            <li key={circle.id}>
              <Link
                to={circlePath(circle.slug)}
                className="flex items-center gap-3 text-sm text-ink"
              >
                <span
                  aria-hidden="true"
                  className={`size-[34px] shrink-0 rounded-[30%] ${CATEGORY_STYLE[circle.category].tileClass}`}
                />
                <span className="min-w-0 flex-1 truncate">{circle.name}</span>
                <RiArrowRightSLine
                  aria-hidden="true"
                  size={16}
                  className={`text-icon-muted ${ICON_EDGE}`}
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

interface FriendsCardProps {
  isMine: boolean;
}

export function FriendsCard({ isMine }: FriendsCardProps): JSX.Element {
  return (
    <section
      aria-labelledby="profile-friends"
      className={`flex items-center justify-between gap-3 ${CARD}`}
    >
      <h2 id="profile-friends" className="text-[13px] font-medium">
        {isMine ? "Friends" : "Mutual friends"}
      </h2>
      <p className="text-[13px] text-ink-muted">
        {isMine ? "No friends yet" : "No mutual friends yet"}
      </p>
    </section>
  );
}
