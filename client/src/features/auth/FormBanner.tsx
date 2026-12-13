import { RiErrorWarningLine } from "@remixicon/react";
import type { JSX } from "react";

interface FormBannerProps {
  message: string | null;
}

export function FormBanner({ message }: FormBannerProps): JSX.Element | null {
  if (message === null) {
    return null;
  }
  return (
    <div
      role="alert"
      className="flex gap-2 rounded-tile bg-tint-pink px-3.5 py-3 text-sm"
    >
      <RiErrorWarningLine
        aria-hidden="true"
        size={18}
        className="shrink-0 text-danger"
      />
      <p>{message}</p>
    </div>
  );
}
