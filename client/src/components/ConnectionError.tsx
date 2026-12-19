import type { JSX } from "react";
import astronautUrl from "../assets/offline-astronaut.svg";
import { Jelly } from "./Jelly.tsx";
import { useOnline } from "../lib/useOnline.ts";

interface CloudPuff {
  x: number;
  y: number;
  r: number;
}

const CLOUD: readonly CloudPuff[] = [
  { x: 34, y: 46, r: 24 },
  { x: 58, y: 38, r: 27 },
  { x: 78, y: 50, r: 19 },
  { x: 52, y: 58, r: 22 },
  { x: 22, y: 58, r: 16 },
];

const OFFLINE_TITLE = "You're offline";
const DEFAULT_TITLE = "Couldn't load this page";

interface ConnectionErrorProps {
  onRetry: () => void;
  title?: string;
  isRetrying?: boolean;
  fullScreen?: boolean;
  level?: 1 | 2;
}

export function ConnectionError({
  onRetry,
  title = DEFAULT_TITLE,
  isRetrying = false,
  fullScreen = false,
  level = 2,
}: ConnectionErrorProps): JSX.Element {
  const isOnline = useOnline();
  const frame = fullScreen
    ? "flex min-h-dvh flex-col items-center justify-center px-6 text-center"
    : "flex flex-col items-center px-6 py-16 text-center";

  if (isRetrying) {
    return (
      <div role="status" className={frame}>
        <Jelly />
        <span className="sr-only">Loading</span>
      </div>
    );
  }

  const Heading = level === 1 ? "h1" : "h2";

  return (
    <div className={frame}>
      <div aria-hidden="true" className="relative h-[126px] w-[150px]">
        <svg
          viewBox="0 0 100 84"
          className="absolute inset-0 size-full fill-surface"
        >
          {CLOUD.map((puff) => (
            <circle
              key={`${puff.x}-${puff.y}`}
              cx={puff.x}
              cy={puff.y}
              r={puff.r}
            />
          ))}
        </svg>
        <img
          src={astronautUrl}
          alt=""
          width={90}
          height={79}
          className="absolute top-[52%] left-1/2 -translate-x-1/2 -translate-y-1/2"
        />
      </div>
      <Heading className="mt-3 text-[15px] font-medium text-ink">
        {isOnline ? title : OFFLINE_TITLE}
      </Heading>
      <p className="mt-1 text-[13px] text-ink-muted">
        Check your connection and try again.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 h-9 rounded-full border border-line px-4 text-[13px] font-medium text-ink"
      >
        Retry
      </button>
    </div>
  );
}
