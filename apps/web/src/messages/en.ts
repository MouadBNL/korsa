/**
 * The interface in English, one group per feature. The source of the keys: `fr.ts` does not
 * compile until it has them all. `{time}` is an argument (ICU MessageFormat).
 */
export const en = {
  language: {
    label: "Language",
  },
  system: {
    title: "System status",
    backToMap: "Back to the map",
    healthy: "The API is healthy.",
    serverTime: "Server time {time}",
    checkAgain: "Check again",
    failure: {
      restarting: "The API is restarting. Try again in a moment.",
      databaseUnavailable: "The API cannot reach its database.",
      unreachable: "The API does not answer.",
      notUnderstood: "The API answered something this page does not understand.",
    },
  },
  theme: {
    title: "Theme",
    option: {
      system: "System",
      light: "Light",
      dark: "Dark",
    },
  },
};
