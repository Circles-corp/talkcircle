import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void): () => void {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

function readOnline(): boolean {
  return navigator.onLine;
}

function readOnlineOnServer(): boolean {
  return true;
}

export function useOnline(): boolean {
  return useSyncExternalStore(subscribe, readOnline, readOnlineOnServer);
}
