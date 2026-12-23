import { RadioCard, RadioGroup } from "@korsa/ui";
import { useTranslations } from "use-intl";
import { useThemePreference } from "../hooks/use-theme-preference.ts";
import { THEME_PREFERENCES, type ThemePreference } from "../model/theme.ts";

/** Theme picker: System, Light, Dark. Applies at once and is remembered in this browser. */
export function ThemePicker() {
  const [preference, setPreference] = useThemePreference();
  const t = useTranslations("theme");
  return (
    <section className="flex flex-col gap-3" aria-labelledby="theme-picker">
      <h2 id="theme-picker" className="text-lg font-medium">
        {t("title")}
      </h2>
      <RadioGroup<ThemePreference>
        aria-label={t("title")}
        value={preference}
        onValueChange={setPreference}
      >
        {THEME_PREFERENCES.map((option) => (
          <RadioCard key={option} value={option} label={t(`option.${option}`)} />
        ))}
      </RadioGroup>
    </section>
  );
}
