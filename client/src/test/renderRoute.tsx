import { render, type RenderResult } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { Provider } from "react-redux";
import { createMemoryRouter, RouterProvider } from "react-router";
import { appRoutes } from "../app/router.ts";
import { makeStore } from "../app/store.ts";

type MemoryRouter = ReturnType<typeof createMemoryRouter>;

interface RenderedRoute extends RenderResult {
  router: MemoryRouter;
  user: UserEvent;
}

export function renderRoute(path: string): RenderedRoute {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  const store = makeStore();
  const result = render(
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>,
  );
  return { ...result, router, user: userEvent.setup() };
}

export function currentPath(router: MemoryRouter): string {
  const { pathname, search } = router.state.location;
  return `${pathname}${search}`;
}
