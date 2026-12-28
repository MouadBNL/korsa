/**
 * The interface in English, one group per feature. The source of the keys: `fr.ts` does not
 * compile until it has them all. `{time}` is an argument (ICU MessageFormat).
 */
export const en = {
  language: {
    label: "Language",
  },
  stations: {
    area: {
      label: "Move the map to",
      rabat: "Rabat",
      sale: "Salé",
      temara: "Témara",
      all: "All",
    },
    map: {
      /** The section with the pins. `canvas` is the map inside it, which the keyboard moves. */
      label: "Station map",
      canvas: "Map",
      zoomIn: "Zoom in",
      zoomOut: "Zoom out",
      backgroundMissing: "The map background can’t load.",
      unavailable: "This browser can’t show the map.",
      notLoaded: "The map couldn’t load. Check your connection, then reload the page.",
    },
    list: {
      /** The heading of the list. `all` is for when there is no map to be in view of. */
      inView:
        "{count, plural, =0 {No station in view} one {# station in view} other {# stations in view}}",
      all: "{count, plural, one {# station} other {# stations}}",
      unknownType: "Unknown taxi type",
      empty: "Zoom out or move the map to find one.",
    },
    taxiType: {
      title: "Taxi type, guessed from the name",
      grand: "Grand taxi",
      petit: "Petit taxi",
      unknown: "Unknown",
    },
    /** What the source says about one station. An edit date is never a check: say "edited". */
    card: {
      close: "Close",
      unverified: "Unverified: no rider has confirmed this station yet.",
      name: {
        ar: "Name in Arabic",
        fr: "Name in French",
      },
      taxiType: "Taxi type",
      type: {
        grand: "Grand taxi, guessed from the name",
        petit: "Petit taxi, guessed from the name",
        unknown: "Unknown",
      },
      city: "City",
      nearbyStreet: "Nearby street",
      coordinates: "Coordinates",
      position: "Position",
      positionSource: {
        point: "A point placed on the map",
        areaCentre: "Approximate: the centre of an area",
      },
      editedOn: "Last edited in OpenStreetMap",
      osmRecord: "See it in OpenStreetMap",
    },
    unnamed: "Unnamed station",
    unnamedNear: "Unnamed station near {street}",
    /** Above the map, when a link names a station that is not, or no longer, in the data. */
    unknownStation: "Korsa doesn’t have the station this link points to.",
    credit: "Unverified stations © OpenStreetMap contributors",
    /** In the place of the map and the list, whatever the reason. */
    notLoaded: "Korsa can’t load the stations right now.",
    tryAgain: "Try again",
  },
  /** In the place of a page that can't show. */
  page: {
    notFound: "This page doesn’t exist.",
    notLoaded: "This page couldn’t open. Check your connection, then try again.",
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
