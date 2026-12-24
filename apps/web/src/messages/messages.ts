import { en } from "./en.ts";
import { fr } from "./fr.ts";

/** The text of the interface in each language. */
export const MESSAGES = { en, fr };

declare module "use-intl" {
  /** Types `useTranslations`: a key that `en.ts` does not have does not compile. */
  interface AppConfig {
    Locale: keyof typeof MESSAGES;
    Messages: typeof en;
  }
}
