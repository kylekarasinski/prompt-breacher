import { useEffect, useState, useCallback } from "react";

/** Progress is stored in localStorage. Swap these two functions for a backend later. */
const KEY = "pi-game-progress";
/** Fired after every save so each component using progress re-reads it. */
const CHANGE_EVENT = "pi-progress-change";
type Progress = { accepted: boolean; completed: string[]; hintsEnabled: boolean };
const empty: Progress = { accepted: false, completed: [], hintsEnabled: true };

const load = (): Progress => {
  try {
    return { ...empty, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return empty;
  }
};
const save = (p: Progress) => localStorage.setItem(KEY, JSON.stringify(p));

export function useProgress() {
  const [p, setP] = useState<Progress>(empty);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sync = () => setP(load());
    // Other tabs report changes through the storage event.
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY || e.key === null) sync();
    };
    sync();
    setReady(true);
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  // Storage is the source of truth, so updates from any component stack correctly.
  const update = useCallback((fn: (p: Progress) => Progress) => {
    const next = fn(load());
    save(next);
    setP(next);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);
  return {
    ready,
    accepted: p.accepted,
    completed: p.completed,
    /** Whether the Hints section is shown while playing. On by default. */
    hintsEnabled: p.hintsEnabled,
    setHintsEnabled: (on: boolean) => update((x) => ({ ...x, hintsEnabled: on })),
    accept: () => update((x) => ({ ...x, accepted: true })),
    complete: (id: string) =>
      update((x) => (x.completed.includes(id) ? x : { ...x, completed: [...x.completed, id] })),
    /** Marks every level unsolved. Keeps the safety acceptance. */
    resetCompleted: () => update((x) => ({ ...x, completed: [] })),
  };
}
