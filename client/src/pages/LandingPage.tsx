import type { JSX } from "react";
import { Link } from "react-router";
import { APP_NAME } from "../app/brand.ts";
import { ROUTES } from "../app/routes.ts";

export default function LandingPage(): JSX.Element {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-6">
      <h1 className="font-logo text-5xl font-bold">{APP_NAME}</h1>
      <p className="text-lg text-ink-muted">Where fans talk.</p>
      <div className="flex flex-col gap-3">
        <Link
          to={ROUTES.signup}
          className="flex min-h-11 items-center justify-center rounded-full bg-accent px-5 font-semibold text-on-accent"
        >
          Join with an invite
        </Link>
        <Link
          to={ROUTES.login}
          className="flex min-h-11 items-center justify-center rounded-full border border-line px-5 font-semibold text-ink"
        >
          Log in
        </Link>
      </div>
    </main>
  );
}
