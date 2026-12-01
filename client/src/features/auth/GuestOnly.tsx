import type { JSX } from "react";
import { Navigate, Outlet, useLocation, useMatch } from "react-router";
import { ROUTES } from "../../app/routes.ts";
import { PageLoading } from "../../components/layout/PageLoading.tsx";
import { readFromPath } from "./redirectTarget.ts";
import { useSession } from "./useSession.ts";

export function GuestOnly(): JSX.Element {
  const session = useSession();
  const location = useLocation();
  const isSignUp = useMatch(ROUTES.signup) !== null;

  if (session.state === "loading") {
    return <PageLoading />;
  }
  if (session.state === "signedIn") {
    const from = readFromPath(location.state);
    const fallback = isSignUp ? ROUTES.explore : ROUTES.home;
    return <Navigate to={from ?? fallback} replace />;
  }
  return <Outlet />;
}
