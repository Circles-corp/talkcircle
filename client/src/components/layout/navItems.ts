import {
  RiAddLine,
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
  isCreate: boolean;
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
    isCreate: false,
  },
  {
    to: ROUTES.explore,
    label: "Explore",
    icon: RiTeamLine,
    activeIcon: RiTeamFill,
    isCreate: false,
  },
  {
    to: ROUTES.create,
    label: "Create",
    icon: RiAddLine,
    activeIcon: RiAddLine,
    isCreate: true,
  },
  {
    to: ROUTES.live,
    label: "Live",
    icon: RiBroadcastLine,
    activeIcon: RiBroadcastFill,
    isCreate: false,
  },
  {
    to: ROUTES.chats,
    label: "Chats",
    icon: RiChat3Line,
    activeIcon: RiChat3Fill,
    isCreate: false,
  },
  {
    to: ROUTES.profile,
    label: "Profile",
    icon: RiUserLine,
    activeIcon: RiUserFill,
    isCreate: false,
  },
];
