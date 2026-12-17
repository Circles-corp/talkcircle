import type { JSX } from "react";
import { Jelly } from "../Jelly.tsx";

export function PageLoading(): JSX.Element {
  return (
    <div role="status" className="flex min-h-dvh items-center justify-center">
      <Jelly />
      <span className="sr-only">Loading</span>
    </div>
  );
}
