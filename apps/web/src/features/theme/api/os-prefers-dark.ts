/** Whether the operating system asks for dark, as an external store (`useSyncExternalStore`). */
const query = () => window.matchMedia("(prefers-color-scheme: dark)");

export const osPrefersDark = {
  get: () => query().matches,
  subscribe: (listener: () => void): (() => void) => {
    const media = query();
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  },
};
