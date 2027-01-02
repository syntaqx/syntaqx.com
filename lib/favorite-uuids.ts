import { useMemo, useSyncExternalStore } from "react";

/** The UUIDs starred on /projects/infiniload. Kept in this browser only. */
const KEY = "infiniload-favorites";
const V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const listeners = new Set<() => void>();
// Used when the browser blocks storage: favorites then last until the tab closes.
let unsaved = "";

function read(): string {
  try {
    return localStorage.getItem(KEY) ?? unsaved;
  } catch {
    return unsaved;
  }
}

/** The favorites in saved text, skipping anything that isn't a v4 UUID. */
export function parseFavorites(saved: string): string[] {
  try {
    const list: unknown = JSON.parse(saved);
    if (!Array.isArray(list)) return [];
    return [...new Set(list.filter((u): u is string => typeof u === "string" && V4.test(u)))];
  } catch {
    return [];
  }
}

/** Adds a UUID to the front, or removes it. */
export function toggled(favorites: string[], uuid: string): string[] {
  return favorites.includes(uuid) ? favorites.filter((u) => u !== uuid) : [uuid, ...favorites];
}

export function toggleFavorite(uuid: string) {
  const next = JSON.stringify(toggled(parseFavorites(read()), uuid));
  try {
    localStorage.setItem(KEY, next);
  } catch {
    unsaved = next;
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Fires for changes made in other tabs.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Favorites, newest first. Empty until the page has hydrated. */
export function useFavorites(): string[] {
  const saved = useSyncExternalStore(subscribe, read, () => "");
  return useMemo(() => parseFavorites(saved), [saved]);
}
