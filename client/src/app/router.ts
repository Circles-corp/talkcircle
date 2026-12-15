import type { ComponentType } from "react";
import { createBrowserRouter, type RouteObject } from "react-router";
import { AppLayout } from "../components/layout/AppLayout.tsx";
import { PageLoading } from "../components/layout/PageLoading.tsx";
import { GuestOnly } from "../features/auth/GuestOnly.tsx";
import { RequireSession } from "../features/auth/RequireSession.tsx";
import { RouteErrorPage } from "../pages/RouteErrorPage.tsx";
import { ROUTES } from "./routes.ts";

interface PageModule {
  default: ComponentType;
}

async function loadPage(
  importPage: () => Promise<PageModule>,
): Promise<{ Component: ComponentType }> {
  const pageModule = await importPage();
  return { Component: pageModule.default };
}

export const appRoutes: RouteObject[] = [
  {
    ErrorBoundary: RouteErrorPage,
    HydrateFallback: PageLoading,
    children: [
      {
        Component: GuestOnly,
        children: [
          {
            path: ROUTES.landing,
            lazy: () => loadPage(() => import("../pages/LandingPage.tsx")),
          },
          {
            path: ROUTES.login,
            lazy: () => loadPage(() => import("../pages/LogInPage.tsx")),
          },
          {
            path: ROUTES.signup,
            lazy: () => loadPage(() => import("../pages/SignUpPage.tsx")),
          },
        ],
      },
      {
        Component: RequireSession,
        children: [
          {
            Component: AppLayout,
            children: [
              {
                path: ROUTES.home,
                lazy: () => loadPage(() => import("../pages/HomePage.tsx")),
              },
              {
                path: ROUTES.explore,
                lazy: () => loadPage(() => import("../pages/ExplorePage.tsx")),
              },
              {
                path: ROUTES.create,
                lazy: () =>
                  loadPage(() => import("../pages/CreatePostPage.tsx")),
              },
              {
                path: ROUTES.live,
                lazy: () => loadPage(() => import("../pages/LivePage.tsx")),
              },
              {
                path: ROUTES.chats,
                lazy: () => loadPage(() => import("../pages/ChatsPage.tsx")),
              },
              {
                path: ROUTES.profile,
                lazy: () =>
                  loadPage(() => import("../pages/MyProfilePage.tsx")),
              },
              {
                path: ROUTES.settings,
                lazy: () => loadPage(() => import("../pages/SettingsPage.tsx")),
              },
              {
                path: ROUTES.userProfile,
                lazy: () => loadPage(() => import("../pages/ProfilePage.tsx")),
              },
              {
                path: ROUTES.circle,
                lazy: () => loadPage(() => import("../pages/CirclePage.tsx")),
              },
              {
                path: ROUTES.search,
                lazy: () => loadPage(() => import("../pages/SearchPage.tsx")),
              },
            ],
          },
        ],
      },
      {
        path: "*",
        lazy: () => loadPage(() => import("../pages/NotFoundPage.tsx")),
      },
    ],
  },
];

export const router = createBrowserRouter(appRoutes);
