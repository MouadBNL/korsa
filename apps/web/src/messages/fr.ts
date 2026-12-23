import type { en } from "./en.ts";

/** The interface in French: a key of `en.ts` that is missing here does not compile. */
export const fr: typeof en = {
  language: {
    label: "Langue",
  },
  system: {
    title: "État du système",
    backToMap: "Retour à la carte",
    healthy: "L’API fonctionne.",
    serverTime: "Heure du serveur : {time}",
    checkAgain: "Vérifier à nouveau",
    failure: {
      restarting: "L’API redémarre. Réessayez dans un instant.",
      databaseUnavailable: "L’API n’arrive pas à joindre sa base de données.",
      unreachable: "L’API ne répond pas.",
      notUnderstood: "L’API a donné une réponse que cette page ne comprend pas.",
    },
  },
  theme: {
    title: "Thème",
    option: {
      system: "Système",
      light: "Clair",
      dark: "Sombre",
    },
  },
};
