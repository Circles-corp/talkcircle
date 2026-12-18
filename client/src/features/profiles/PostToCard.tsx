import {
  RiCameraLine,
  RiDonutChartLine,
  RiLayoutGridLine,
  RiPushpinLine,
  RiTeamLine,
  type RemixiconComponentType,
} from "@remixicon/react";
import type { JSX } from "react";
import { ICON_EDGE } from "../../components/iconEdge.ts";

interface PostTarget {
  title: string;
  description: string;
  icon: RemixiconComponentType;
  iconClass: string;
  tintClass: string;
  action: string;
  actionIcon: RemixiconComponentType;
}

const POST_TARGETS: readonly PostTarget[] = [
  {
    title: "Circles",
    description: "Pin to a circle you joined",
    icon: RiTeamLine,
    iconClass: "",
    tintClass: "bg-tint-teal",
    action: "Pin",
    actionIcon: RiPushpinLine,
  },
  {
    title: "Feed",
    description: "Photos, videos, book snippets, match reactions",
    icon: RiLayoutGridLine,
    iconClass: ICON_EDGE,
    tintClass: "bg-tint-violet",
    action: "Post",
    actionIcon: RiCameraLine,
  },
  {
    title: "Story",
    description: "Disappears after 24 hours",
    icon: RiDonutChartLine,
    iconClass: ICON_EDGE,
    tintClass: "bg-tint-pink",
    action: "Add",
    actionIcon: RiCameraLine,
  },
];

export function PostToCard(): JSX.Element {
  return (
    <section aria-labelledby="post-to-title" className="pt-[18px]">
      <h2 id="post-to-title" className="mb-2 text-[13px] font-medium">
        Post to…
      </h2>
      <ul className="rounded-[20px] bg-surface px-3.5 py-1">
        {POST_TARGETS.map((target) => {
          const Icon = target.icon;
          const ActionIcon = target.actionIcon;
          return (
            <li
              key={target.title}
              className="flex items-center gap-3 border-line py-2.5 not-first:border-t"
            >
              <span
                aria-hidden="true"
                className={`flex size-10 shrink-0 items-center justify-center rounded-full text-ink ${target.tintClass}`}
              >
                <Icon size={18} className={target.iconClass} />
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm font-medium">{target.title}</span>
                <span className="text-xs text-ink-muted">
                  {target.description}
                </span>
              </div>
              <button
                type="button"
                disabled
                aria-label={`${target.action} to ${target.title}`}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-canvas px-3 text-[13px] font-medium text-ink disabled:cursor-default"
              >
                <ActionIcon
                  aria-hidden="true"
                  size={16}
                  className={ICON_EDGE}
                />
                {target.action}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
