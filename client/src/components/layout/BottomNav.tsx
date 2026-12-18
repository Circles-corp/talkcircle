import type { JSX } from "react";
import { NavLink } from "react-router";
import { NAV_ICON_SIZE, NAV_ITEMS } from "./navItems.ts";
import { ICON_EDGE } from "../iconEdge.ts";

export function BottomNav(): JSX.Element {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-4 bottom-[calc(16px+env(safe-area-inset-bottom))] z-30 rounded-[24px] border border-line bg-raised shadow-[0_8px_24px_rgba(0,0,0,0.18)] md:hidden"
    >
      <ul className="mx-auto flex max-w-xl items-center justify-around px-2 py-1.5">
        {NAV_ITEMS.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              aria-label={item.label}
              className="flex size-11 items-center justify-center"
            >
              {({ isActive }) => {
                const Icon = isActive ? item.activeIcon : item.icon;
                return (
                  <Icon
                    aria-hidden="true"
                    size={NAV_ICON_SIZE}
                    className={`${ICON_EDGE} ${isActive ? "text-ink" : "text-ink-muted"}`}
                  />
                );
              }}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
