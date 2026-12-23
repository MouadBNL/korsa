import { useSyncExternalStore } from "react";
import { languagePreference } from "../api/language-preference.ts";
import type { Language } from "../model/language.ts";

/** The language of the interface and a setter that remembers the choice in this browser. */
export function useLanguage(): readonly [Language, (next: Language) => void] {
  const language = useSyncExternalStore(languagePreference.subscribe, languagePreference.get);
  return [language, languagePreference.set];
}
