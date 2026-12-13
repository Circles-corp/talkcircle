import type { JSX } from "react";
import { NavLink } from "react-router";
import { NAV_ICON_EDGE, NAV_ICON_SIZE, NAV_ITEMS } from "./navItems.ts";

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
                if (item.isCreate) {
                  return (
                    <span className="flex h-8 w-11 items-center justify-center rounded-[10px] bg-ink text-canvas">
                      <item.icon
                        aria-hidden="true"
                        size={NAV_ICON_SIZE}
                        className={NAV_ICON_EDGE}
                      />
                    </span>
                  );
                }
                const Icon = isActive ? item.activeIcon : item.icon;
                return (
                  <Icon
                    aria-hidden="true"
                    size={NAV_ICON_SIZE}
                    className={`${NAV_ICON_EDGE} ${isActive ? "text-ink" : "text-ink-muted"}`}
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
