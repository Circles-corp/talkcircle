import type { JSX } from "react";
import { APP_NAME } from "../../app/brand.ts";

interface SessionErrorProps {
  onRetry: () => void;
}

export function SessionError({ onRetry }: SessionErrorProps): JSX.Element {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 p-6">
      <h1 className="font-display text-2xl font-bold">
        Couldn't reach {APP_NAME}
      </h1>
      <p className="text-ink-muted">Check your connection, then try again.</p>
      <button
        type="button"
        onClick={onRetry}
        className="flex min-h-11 items-center justify-center rounded-full bg-accent px-5 font-semibold text-on-accent"
      >
        Try again
      </button>
    </main>
  );
}
