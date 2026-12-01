import type { JSX } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { ROUTES } from "../../app/routes.ts";
import { PageLoading } from "../../components/layout/PageLoading.tsx";
import type { FromState } from "./redirectTarget.ts";
import { SessionError } from "./SessionError.tsx";
import { useSession } from "./useSession.ts";

export function RequireSession(): JSX.Element {
  const session = useSession();
  const location = useLocation();

  if (session.state === "loading") {
    return <PageLoading />;
  }
  if (session.state === "error") {
    return <SessionError onRetry={session.retry} />;
  }
  if (session.state === "signedOut") {
    const state: FromState = {
      from: `${location.pathname}${location.search}${location.hash}`,
    };
    return <Navigate to={ROUTES.login} replace state={state} />;
  }
  return <Outlet />;
}
