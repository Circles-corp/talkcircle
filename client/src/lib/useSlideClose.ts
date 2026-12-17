import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type AnimationEvent,
} from "react";

const SLIDE_MS = 360;
const FALLBACK_MS = SLIDE_MS + 150;
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function prefersReducedMotion(): boolean {
  if (typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

export function slideClass(isClosing: boolean): string {
  return isClosing
    ? "motion-safe:animate-slide-down"
    : "motion-safe:animate-slide-up";
}

export function pageSlideClass(isClosing: boolean): string {
  return isClosing
    ? "motion-safe:animate-page-down"
    : "motion-safe:animate-page-up";
}

interface SlideClose {
  isClosing: boolean;
  close: () => void;
  onAnimationEnd: (event: AnimationEvent<HTMLElement>) => void;
}

export function useSlideClose(onClosed: () => void): SlideClose {
  const [isClosing, setIsClosing] = useState(false);
  const onClosedRef = useRef(onClosed);
  const finishedRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    onClosedRef.current = onClosed;
  }, [onClosed]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const finish = useCallback(() => {
    if (finishedRef.current) {
      return;
    }
    finishedRef.current = true;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    onClosedRef.current();
  }, []);

  const close = useCallback(() => {
    if (finishedRef.current || timerRef.current !== null) {
      return;
    }
    if (prefersReducedMotion()) {
      finish();
      return;
    }
    setIsClosing(true);
    timerRef.current = window.setTimeout(finish, FALLBACK_MS);
  }, [finish]);

  const onAnimationEnd = useCallback(
    (event: AnimationEvent<HTMLElement>) => {
      if (event.target !== event.currentTarget || !isClosing) {
        return;
      }
      finish();
    },
    [isClosing, finish],
  );

  return { isClosing, close, onAnimationEnd };
}
