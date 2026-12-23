/** The languages the interface is written in (src/messages holds the text). */
export type Language = "en" | "fr";

export const LANGUAGES: readonly Language[] = ["en", "fr"];

const FALLBACK: Language = "en";

const known = (code: string | undefined): Language | undefined =>
  LANGUAGES.find((language) => language === code);

/**
 * The language to show: the one the rider picked, else the first of the browser's languages we
 * have (`fr-MA` counts as French), else English.
 */
export function chooseLanguage(
  stored: string | null,
  browserLanguages: readonly string[],
): Language {
  const picked = known(stored ?? undefined);
  if (picked !== undefined) return picked;
  for (const tag of browserLanguages) {
    const language = known(tag.split("-")[0]?.toLowerCase());
    if (language !== undefined) return language;
  }
  return FALLBACK;
}
