import { readStorage, writeStorage } from "./storage.adapter.ts";

type PreferenceOptions<T extends string> = {
  /** Its localStorage key. */
  readonly key: string;
  /** The preference for what is stored: null when nothing is. */
  readonly parse: (stored: string | null) => T;
  /** What to store for a preference: null to store nothing. */
  readonly serialize: (preference: T) => string | null;
  /** Puts the preference on the page, outside React (an attribute of <html>). */
  readonly apply: (preference: T) => void;
};

/**
 * A preference as an external store: it lives in localStorage and on <html>, and can change from
 * another tab. Read it with `useSyncExternalStore(subscribe, get)`, never by copying it into
 * state. Call `apply()` once before the first render.
 */
export function createStoredPreference<T extends string>(options: PreferenceOptions<T>) {
  const listeners = new Set<() => void>();
  // The choice, when storage refused it: it still holds for this page, it is just not remembered.
  let unsaved: T | null = null;

  const get = (): T => {
    if (unsaved !== null) return unsaved;
    const stored = readStorage(options.key);
    return options.parse(stored.ok ? stored.value : null);
  };

  const apply = (): void => options.apply(get());

  const set = (preference: T): void => {
    const written = writeStorage(options.key, options.serialize(preference));
    unsaved = written.ok ? null : preference;
    apply();
    for (const listener of listeners) listener();
  };

  const subscribe = (listener: () => void): (() => void) => {
    // Another tab changed the preference: apply it here too, then re-render readers.
    const onStorage = (event: StorageEvent) => {
      if (event.key !== options.key) return;
      apply();
      listener();
    };
    listeners.add(listener);
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  };

  return { get, set, apply, subscribe };
}
