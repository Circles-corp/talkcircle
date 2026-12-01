import { useState, type JSX } from "react";
import { useLogoutMutation } from "../../app/api.ts";
import { toApiProblem } from "../../lib/apiError.ts";

export function LogOutButton(): JSX.Element {
  const [logout, { isLoading }] = useLogoutMutation();
  const [error, setError] = useState<string | null>(null);

  async function handleLogOut(): Promise<void> {
    setError(null);
    try {
      await logout().unwrap();
    } catch (caught: unknown) {
      setError(toApiProblem(caught).message);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={isLoading}
        onClick={() => {
          void handleLogOut();
        }}
        className="flex min-h-11 items-center justify-center rounded-full border border-line px-5 font-semibold text-ink disabled:opacity-60"
      >
        {isLoading ? "Logging Out.." : "Log out"}
      </button>
      {error === null ? null : (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
