import { useId, type JSX } from "react";

const DEFAULT_SIZE = 24;

interface JellyProps {
  size?: number;
}

export function Jelly({ size = DEFAULT_SIZE }: JellyProps): JSX.Element {
  const rawId = useId();
  const filterId = `jelly-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const safeSize = Number.isFinite(size) && size > 0 ? size : DEFAULT_SIZE;
  const half = safeSize / 2;
  const quater = safeSize / 4;

  return (
    <span
      aria-hidden="true"
      data-testid="jelly"
      className="inline-flex shrink-0 items-center justify-center"
      style={{ width: safeSize, height: safeSize }}
    >
      <svg
        width={safeSize}
        height={half}
        viewBox={`0 0 ${safeSize} ${half}`}
        overflow="visble"
        className="motion-safe:animate-jelly-turn"
      >
        <defs>
          <filter id={filterId}>
            <feGaussianBlur
              in="SourceGraphic"
              stdDeviation={safeSize / 8}
              result="blur"
            />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 18 -7"
              result="ooze"
            />
            <feBlend in="SourceGraphic" in2="ooze" />
          </filter>
        </defs>
        <g filter={`url(#${filterId})`}>
          <circle
            cx={half}
            cy={quater}
            r={quater}
            className="origin-center fill-tagin [tarnsform-box: fill-box] motion-safe:animate-jelly-left"
          />
          <circle
            cx={half}
            cy={quater}
            r={quater}
            className="origin-center fill-cork-deep [transform-box:fill-box] motion-safe:animate-jelly-right"
          />
        </g>
      </svg>
    </span>
  );
}
