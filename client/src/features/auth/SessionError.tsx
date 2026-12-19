import type { JSX } from "react";
import { APP_NAME } from "../../app/brand.ts";
import { ConnectionError } from "../../components/ConnectionError.tsx";

interface SessionErrorProps {
  onRetry: () => void;
}

export function SessionError({ onRetry }: SessionErrorProps): JSX.Element {
  return (
    <main>
      <ConnectionError
        title={`Couldn't reach ${APP_NAME}`}
        level={1}
        fullScreen
        onRetry={onRetry}
      />
    </main>
  );
}
