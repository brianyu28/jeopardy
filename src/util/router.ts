// A tiny hash router: "#/edit/<id>" opens the editor, "#/play" is the game in
// progress, and no hash is the home page. Hash URLs work on any static host.

import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
}

export function useRoute(): string {
  return useSyncExternalStore(subscribe, () => window.location.hash);
}

// Navigates to a hash like "#/play", or to the home page for "".
export function navigate(hash: string, { replace = false } = {}) {
  const url = hash || window.location.pathname + window.location.search;
  if (replace) window.history.replaceState(null, "", url);
  else window.history.pushState(null, "", url);
  listeners.forEach((listener) => listener());
}
