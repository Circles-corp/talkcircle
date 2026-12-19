import type { JSX } from "react";
import { ActionSpinner } from "../../components/ActionSpinner.tsx";

interface SubmitButtonProps {
  label: string;
  busyLabel: string;
  isBusy: boolean;
}

export function SubmitButton({
  label,
  busyLabel,
  isBusy,
}: SubmitButtonProps): JSX.Element {
  return (
    <button
      type="submit"
      disabled={isBusy}
      aria-busy={isBusy}
      className="flex min-h-13 items-center justify-center gap-2 rounded-full bg-accent px-5 text-base font-extrabold text-on-accent disabled:opacity-60"
    >
      {isBusy ? <ActionSpinner /> : null}
      {isBusy ? busyLabel : label}
    </button>
  );
}
