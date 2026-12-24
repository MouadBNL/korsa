import { createStoredPreference } from "../../../lib/stored-preference.ts";
import { parseThemePreference, themeAttribute } from "../model/theme.ts";

/** The theme preference, in localStorage and on <html data-theme> (`useThemePreference()`). */
export const themePreference = createStoredPreference({
  // Also read by the inline script in index.html, which applies it before the first paint.
  key: "app:theme",
  parse: parseThemePreference,
  serialize: (preference) => (preference === "system" ? null : preference),
  apply: (preference) => {
    const attribute = themeAttribute(preference);
    if (attribute === null) delete document.documentElement.dataset["theme"];
    else document.documentElement.dataset["theme"] = attribute;
  },
});
