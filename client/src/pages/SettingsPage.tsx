import { RiArrowLeftLine } from "@remixicon/react";
import type { JSX } from "react";
import { useLocation, useNavigate } from "react-router";
import { ROUTES } from "../app/routes.ts";
import { LogOutButton } from "../features/auth/LogOutButton.tsx";
import { pageSlideClass, useSlideClose } from "../lib/useSlideClose.ts";
import { ICON_EDGE } from "../components/iconEdge.ts";

export default function SettingsPage(): JSX.Element {
  const location = useLocation();
  const navigate = useNavigate();

  function goBack(): void {
    if (location.key === "default") {
      void navigate(ROUTES.profile);
      return;
    }
    void navigate(-1);
  }

  const page = useSlideClose(goBack);

  return (
    <div
      onAnimationEnd={page.onAnimationEnd}
      className={`flex flex-col ${pageSlideClass(page.isClosing)}`}
    >
      <header className="-mx-4 -mt-4 flex min-h-[58px] items-center gap-2.5 border-b border-line px-3.5 pt-3 pb-2.5">
        <button
          type="button"
          onClick={page.close}
          aria-label="Back"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface text-ink"
        >
          <RiArrowLeftLine aria-hidden="true" size={18} className={ICON_EDGE} />
        </button>
        <h1 className="min-w-0 flex-1 truncate text-base font-bold">
          Settings
        </h1>
      </header>
      <section aria-labelledby="settings-account" className="pt-3">
        <h2
          id="settings-account"
          className="mt-4 mb-1.5 text-xs font-extrabold tracking-[0.08em] text-ink-muted uppercase"
        >
          Account
        </h2>
        <LogOutButton />
      </section>
    </div>
  );
}
