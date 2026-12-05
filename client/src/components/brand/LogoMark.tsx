import type { JSX } from "react";

type LogoBackground = "cork" | "canvas";

interface LogoMarkProps {
  size: number;
  background: LogoBackground;
}

const OUTLINE_CLASS: Record<LogoBackground, string> = {
  cork: "stroke-cork",
  canvas: "stroke-canvas",
};

export function LogoMark({ size, background }: LogoMarkProps): JSX.Element {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className="shrink-0"
    >
      <path
        className="fill-accent"
        d="M15 3.2a6.4 6.4 0 1 1-3.6 11.7l-2.8 1 .9-2.9A6.4 6.4 0 0 1 15 3.2z"
      />
      <path
        className={`fill-pin ${OUTLINE_CLASS[background]}`}
        strokeWidth={1.4}
        d="M9.4 8.4a6.8 6.8 0 1 1-3.8 12.4l-3 1 1-3A6.8 6.8 0 0 1 9.4 8.4z"
      />
    </svg>
  );
}
