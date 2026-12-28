import { createStoredPreference } from "../../../lib/stored-preference.ts";
import { chooseLanguage } from "../model/language.ts";

/** The language of the interface, in localStorage and on <html lang> (`useLanguage()`). */
export const languagePreference = createStoredPreference({
  key: "app:language",
  parse: (stored) => chooseLanguage(stored, window.navigator.languages),
  serialize: (language) => language,
  apply: (language) => {
    document.documentElement.lang = language;
  },
});
