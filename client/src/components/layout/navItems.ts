import {
  RiBroadcastFill,
  RiBroadcastLine,
  RiChat3Fill,
  RiChat3Line,
  RiHome5Fill,
  RiHome5Line,
  RiTeamFill,
  RiTeamLine,
  RiUserFill,
  RiUserLine,
  type RemixiconComponentType,
} from "@remixicon/react";
import { ROUTES } from "../../app/routes.ts";

export interface NavItem {
  to: string;
  label: string;
  icon: RemixiconComponentType;
  activeIcon: RemixiconComponentType;
}

export const NAV_ICON_SIZE = 20;

export const NAV_ICON_EDGE =
  "stroke-current stroke-[0.8] [stroke-linejoin:round]";

export const NAV_ITEMS: readonly NavItem[] = [
  {
    to: ROUTES.home,
    label: "Home",
    icon: RiHome5Line,
    activeIcon: RiHome5Fill,
  },
  {
    to: ROUTES.explore,
    label: "Explore",
    icon: RiTeamLine,
    activeIcon: RiTeamFill,
  },
  {
    to: ROUTES.live,
    label: "Live",
    icon: RiBroadcastLine,
    activeIcon: RiBroadcastFill,
  },
  {
    to: ROUTES.chats,
    label: "Chats",
    icon: RiChat3Line,
    activeIcon: RiChat3Fill,
  },
  {
    to: ROUTES.profile,
    label: "Profile",
    icon: RiUserLine,
    activeIcon: RiUserFill,
  },
];
