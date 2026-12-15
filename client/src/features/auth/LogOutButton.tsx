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
        className="flex w-full items-center border-b border-line py-3.5 text-start text-[15px] text-live disabled:opacity-60"
      >
        {isLoading ? "Logging out..." : "Log out"}
      </button>
      {error === null ? null : (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
