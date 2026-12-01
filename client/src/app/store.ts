import { configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { api } from "./api.ts";

export function makeStore() {
  return configureStore({
    reducer: {
      [api.reducerPath]: api.reducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(api.middleware),
  });
}

export type Appstore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<Appstore["getState"]>;
export type AppDispatch = Appstore["dispatch"];

export const store: Appstore = makeStore();

setupListeners(store.dispatch);
