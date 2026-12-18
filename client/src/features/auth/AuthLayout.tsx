import { RiArrowLeftLine } from "@remixicon/react";
import type { JSX, ReactNode } from "react";
import { Link } from "react-router";
import { APP_NAME } from "../../app/brand.ts";
import { ROUTES } from "../../app/routes.ts";
import { ICON_EDGE } from "../../components/iconEdge.ts";

interface AuthLayoutProps {
  sticker: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthLayout({
  sticker,
  title,
  subtitle,
  children,
}: AuthLayoutProps): JSX.Element {
  return (
    <div className="min-h-dvh bg-cork">
      <main className="mx-auto flex max-w-md flex-col gap-6 px-4 pt-4 pb-10">
        <div className="flex items-center gap-3">
          <Link
            to={ROUTES.landing}
            aria-label={`Back to the ${APP_NAME} home page`}
            className="flex size-11 items-center justify-center rounded-full bg-canvas/60 text-ink"
          >
            <RiArrowLeftLine
              aria-hidden="true"
              size={20}
              className={ICON_EDGE}
            />
          </Link>
          <span className="font-logo text-2xl font-extrabold tracking-tight">
            {APP_NAME}
          </span>
        </div>
        <section className="relative flex flex-col gap-5 rounded-lg bg-raised px-5 pt-8 pb-6 shadow-[0_3px_0_rgba(0,0,0,0.08)]">
          <span
            aria-hidden="true"
            className="absolute -top-2 left-1/2 size-[18px] -translate-x-1/2 rounded-full bg-pin shadow-[0_2px_0_rgba(0,0,0,0.15)]"
          />
          <span className="self-start rounded-md bg-tint-amber px-2 py-1 text-[11px] font-extrabold tracking-[0.08em]">
            {sticker}
          </span>
          <header className="flex flex-col gap-1">
            <h1 className="font-display text-3xl font-extrabold">{title}</h1>
            <p className="text-ink-muted">{subtitle}</p>
          </header>
          {children}
        </section>
      </main>
    </div>
  );
}
