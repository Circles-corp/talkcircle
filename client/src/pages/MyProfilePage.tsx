import type { JSX } from "react";
import { LogOutButton } from "../features/auth/LogOutButton.tsx";
import { useSession } from "../features/auth/useSession.ts";

export default function MyProfilePage(): JSX.Element | null {
  const session = useSession();

  if (session.state !== "signedIn") {
    return null;
  }
  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-bold">
          {session.user.displayName}
        </h1>
        <p className="text-ink-muted">@{session.user.username}</p>
      </header>
      <p className="text-ink-muted">Your full profile is coming next.</p>
      <LogOutButton />
    </section>
  );
}
