/**
 * The only place in apps/web that reads the build's environment (`import.meta.env`). Vite copies
 * these values into the files it serves, so nothing secret belongs here. See .env.example.
 */
import * as z from "zod";

/** Unset or left blank in .env: the default. */
const address = (fallback: string) =>
  z
    .string()
    .optional()
    .transform((value) => value || fallback);

const EnvSchema = z.object({
  /** MapLibre styles of the map background, for the light and the dark theme. */
  VITE_MAP_STYLE_LIGHT: address("https://tiles.openfreemap.org/styles/positron"),
  VITE_MAP_STYLE_DARK: address("https://tiles.openfreemap.org/styles/dark"),
});

export const env = EnvSchema.parse(import.meta.env);
