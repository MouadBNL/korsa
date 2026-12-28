import { useEffect } from "react";
import { env } from "../../../env.ts";
import type { MapBackground } from "../../../lib/draw-background.ts";
import type { MapHandle } from "../../../lib/map.ts";
import { useColorScheme } from "../../theme/index.ts";

const BACKGROUNDS: Record<ReturnType<typeof useColorScheme>, MapBackground> = {
  light: { style: env.VITE_MAP_STYLE_LIGHT, lightenLabels: false },
  dark: { style: env.VITE_MAP_STYLE_DARK, lightenLabels: true },
};

/** Draws the streets behind the pins in the app's theme. */
export function useMapBackground(map: MapHandle | null): void {
  const scheme = useColorScheme();
  useEffect(() => map?.setBackground(BACKGROUNDS[scheme]), [map, scheme]);
}
