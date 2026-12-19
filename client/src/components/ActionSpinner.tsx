import { RiLoader2Line } from "@remixicon/react";
import type { JSX } from "react";

const DEFAULT_SIZE = 18;

interface ActionSpinnerProps {
  size?: number;
}

export function ActionSpinner({
  size = DEFAULT_SIZE,
}: ActionSpinnerProps): JSX.Element {
  return (
    <RiLoader2Line
      aria-hidden="true"
      data-testid="action-spinner"
      size={size}
      className="shrink-0 motion-safe:animate-spin"
    />
  );
}
