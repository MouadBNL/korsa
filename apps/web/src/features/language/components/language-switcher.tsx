import { Button } from "@korsa/ui";
import { useTranslations } from "use-intl";
import { useLanguage } from "../hooks/use-language.ts";
import { LANGUAGES, type Language } from "../model/language.ts";

/** Each language in its own words, whatever the current one, so its readers recognise it. */
const NAMES: Record<Language, string> = { en: "English", fr: "Français" };

/** A button per language. Applies at once and is remembered in this browser. */
export function LanguageSwitcher() {
  const [current, setLanguage] = useLanguage();
  const t = useTranslations("language");
  return (
    <fieldset className="flex gap-1" aria-label={t("label")}>
      {LANGUAGES.map((language) => (
        <Button
          key={language}
          size="sm"
          variant={language === current ? "secondary" : "ghost"}
          aria-pressed={language === current}
          lang={language}
          onClick={() => setLanguage(language)}
        >
          {NAMES[language]}
        </Button>
      ))}
    </fieldset>
  );
}
