import { useEffect, type JSX } from "react";

const TOAST_MS = 2400;

interface ToastProps {
  message: string;
  onDone: () => void;
}

export function Toast({ message, onDone }: ToastProps): JSX.Element {
  useEffect(() => {
    const timer = window.setTimeout(onDone, TOAST_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [message, onDone]);

  return (
    <div
      role="status"
      className="fixed inset-x-3.5 bottom-[calc(140px+env(safe-area-inset-bottom))] z-50 mx-auto max-w-xl rounded-[12px] bg-cork px-3.5 py-2.5 text-[13px] text-ink md:bottom-8"
    >
      {message}
    </div>
  );
}
