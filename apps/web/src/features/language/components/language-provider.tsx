import type { ReactNode } from "react";
import { IntlProvider } from "use-intl";
import { MESSAGES } from "../../../messages/messages.ts";
import { useLanguage } from "../hooks/use-language.ts";

/** Times are shown where the rider is, whatever the language. */
const TIME_ZONE = new Intl.DateTimeFormat().resolvedOptions().timeZone;

/** Gives every component below it the text, dates and times of the current language. */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language] = useLanguage();
  return (
    <IntlProvider locale={language} messages={MESSAGES[language]} timeZone={TIME_ZONE}>
      {children}
    </IntlProvider>
  );
}
