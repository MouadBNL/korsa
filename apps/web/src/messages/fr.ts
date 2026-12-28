import type { en } from "./en.ts";

/** The interface in French: a key of `en.ts` that is missing here does not compile. */
export const fr: typeof en = {
  language: {
    label: "Langue",
  },
  stations: {
    area: {
      label: "Déplacer la carte vers",
      rabat: "Rabat",
      sale: "Salé",
      temara: "Témara",
      all: "Tout",
    },
    map: {
      label: "Carte des stations",
      canvas: "Carte",
      zoomIn: "Zoomer",
      zoomOut: "Dézoomer",
      backgroundMissing: "Le fond de carte ne se charge pas.",
      unavailable: "Ce navigateur ne peut pas afficher la carte.",
      notLoaded:
        "La carte n’a pas pu se charger. Vérifiez votre connexion, puis rechargez la page.",
    },
    list: {
      inView:
        "{count, plural, =0 {Aucune station visible} one {# station visible} other {# stations visibles}}",
      all: "{count, plural, one {# station} other {# stations}}",
      unknownType: "Type de taxi inconnu",
      empty: "Dézoomez ou déplacez la carte pour en trouver une.",
    },
    taxiType: {
      title: "Type de taxi, deviné d’après le nom",
      grand: "Grand taxi",
      petit: "Petit taxi",
      unknown: "Inconnu",
    },
    card: {
      close: "Fermer",
      unverified: "Non vérifiée : aucun voyageur n’a encore confirmé cette station.",
      name: {
        ar: "Nom en arabe",
        fr: "Nom en français",
      },
      taxiType: "Type de taxi",
      type: {
        grand: "Grand taxi, deviné d’après le nom",
        petit: "Petit taxi, deviné d’après le nom",
        unknown: "Inconnu",
      },
      city: "Ville",
      nearbyStreet: "Rue proche",
      coordinates: "Coordonnées",
      position: "Position",
      positionSource: {
        point: "Un point placé sur la carte",
        areaCentre: "Approximative : le centre d’une zone",
      },
      editedOn: "Dernière modification dans OpenStreetMap",
      osmRecord: "Voir dans OpenStreetMap",
    },
    unnamed: "Station sans nom",
    unnamedNear: "Station sans nom près de {street}",
    unknownStation: "Korsa n’a pas la station indiquée par ce lien.",
    credit: "Stations non vérifiées © contributeurs OpenStreetMap",
    notLoaded: "Korsa n’arrive pas à charger les stations pour le moment.",
    tryAgain: "Réessayer",
  },
  page: {
    notFound: "Cette page n’existe pas.",
    notLoaded: "Cette page n’a pas pu s’ouvrir. Vérifiez votre connexion, puis réessayez.",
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
