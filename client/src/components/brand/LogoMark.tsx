import type { JSX } from "react";

interface LogoMarkProps {
  size: number;
}

export function LogoMark({ size }: LogoMarkProps): JSX.Element {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className="shrink-0"
    >
      <circle className="fill-accent" cx={15} cy={9.6} r={6.4} />
      <path
        className="fill-pin"
        d="M9.4 8.4a6.8 6.8 0 1 1-3.8 12.4l-3 1 1-3A6.8 6.8 0 0 1 9.4 8.4z"
      />
    </svg>
  );
}
