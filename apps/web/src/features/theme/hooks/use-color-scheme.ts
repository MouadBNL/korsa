import { useSyncExternalStore } from "react";
import { osPrefersDark } from "../api/os-prefers-dark.ts";
import { colorScheme, type ColorScheme } from "../model/theme.ts";
import { useThemePreference } from "./use-theme-preference.ts";

/** Light or dark, as on screen now: for what CSS tokens cannot reach, such as the map. */
export function useColorScheme(): ColorScheme {
  const [preference] = useThemePreference();
  const prefersDark = useSyncExternalStore(osPrefersDark.subscribe, osPrefersDark.get);
  return colorScheme(preference, prefersDark);
}
