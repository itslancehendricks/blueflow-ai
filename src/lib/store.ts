import { useSyncExternalStore } from "react";
import { appStateSchema, type Activity, type AppState } from "./types";

const KEY = "blueflow:v1";
const MAX_ACTIVITY = 20;

export const initialState: AppState = {
  prefs: { name: "", defaultTone: "Formal", defaultAudience: "Client", planMode: "daily" },
  stats: { email: 0, meeting: 0, plan: 0 },
  activity: [],
  plannerTasks: [],
};

// Browser-only state. The server never reads or writes it: it renders initialState.
let cache: AppState = initialState;
let loaded = false;
const listeners = new Set<() => void>();

function read(): AppState {
  if (!loaded) {
    loaded = true;
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        const parsed = appStateSchema.safeParse(JSON.parse(raw));
        if (parsed.success) cache = parsed.data;
      }
    } catch {
      // Storage blocked or corrupt: start from defaults.
    }
  }
  return cache;
}

export function setApp(update: (prev: AppState) => AppState) {
  cache = update(read());
  try {
    window.localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    // Storage full or blocked: keep working in memory for this visit.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useApp(): AppState {
  return useSyncExternalStore(subscribe, read, () => initialState);
}

const noopSubscribe = () => () => {};
/** False on the server and during hydration, true afterwards. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

/** Saves a piece of work. A new id counts towards the statistics; an existing id is replaced. */
export function saveActivity(entry: Activity) {
  setApp((prev) => {
    const exists = prev.activity.some((a) => a.id === entry.id);
    const rest = prev.activity.filter((a) => a.id !== entry.id);
    return {
      ...prev,
      activity: [entry, ...rest].slice(0, MAX_ACTIVITY),
      stats: exists ? prev.stats : { ...prev.stats, [entry.type]: prev.stats[entry.type] + 1 },
    };
  });
}

export function clearWork() {
  setApp((prev) => ({ ...prev, activity: [], stats: initialState.stats, plannerTasks: [] }));
}

/** Minutes a piece of work is assumed to save. Shown to the user as an estimate. */
export const MINUTES_SAVED = { email: 8, meeting: 20, plan: 15 } as const;
