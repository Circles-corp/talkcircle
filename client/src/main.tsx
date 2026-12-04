import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { RouterProvider } from "react-router";
import "./index.css";
import { router } from "./app/router.ts";
import { store } from "./app/store.ts";
import { startThemeSync } from "./lib/theme.ts";
import { shouldUseMocks } from "./lib/mockMode.ts";

const rootElement = document.getElementById("root");

if (rootElement === null) {
  throw new Error("Root element #root was not found in index.html");
}

async function enableMocking(): Promise<void> {
  if (!shouldUseMocks(import.meta.env.VITE_USE_MOCKS, import.meta.env.DEV)) {
    return;
  }
  const { worker } = await import("./mocks/browser.ts");
  await worker.start({ onUnhandledFrame: "bypass" });
}

function renderApp(element: HTMLElement): void {
  createRoot(element).render(
    <StrictMode>
      <Provider store={store}>
        <RouterProvider router={router} />
      </Provider>
    </StrictMode>,
  );
}

startThemeSync();

enableMocking()
  .catch((error: unknown) => {
    console.error("The mock API could not start.", error);
  })
  .finally(() => {
    renderApp(rootElement);
  });
