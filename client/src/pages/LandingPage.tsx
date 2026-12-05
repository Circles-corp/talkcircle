import type { JSX } from "react";
import { Link } from "react-router";
import { APP_NAME } from "../app/brand.ts";
import { ROUTES } from "../app/routes.ts";
import { LogoMark } from "../components/brand/LogoMark.tsx";

const LOGO_SIZE = 132;

export default function LandingPage(): JSX.Element {
  return (
    <div className="min-h-dvh bg-cork text-ink">
      <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
        <span className="self-center rounded-md bg-tint-amber px-2 py-1 text-[11px] font-extrabold tracking-[0.08em] uppercase">
          Invite-only beta
        </span>
        <div className="flex flex-1 flex-col items-center justify-center gap-5 py-8 text-center">
          <LogoMark size={LOGO_SIZE} background="cork" />
          <h1 className="font-display text-[32px] leading-tight font-extrabold tracking-tight">
            Join {APP_NAME}
          </h1>
        </div>
        <div className="flex flex-col gap-3">
          <Link
            to={ROUTES.signup}
            className="flex min-h-[52px] items-center justify-center rounded-full bg-accent px-5 font-bold text-on-accent"
          >
            Join with an invite
          </Link>
          <Link
            to={ROUTES.login}
            className="flex min-h-[52px] items-center justify-center rounded-full bg-raised px-5 font-bold text-ink"
          >
            Log in
          </Link>
        </div>
      </main>
    </div>
  );
}
