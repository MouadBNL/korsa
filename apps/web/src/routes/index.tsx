import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslations } from "use-intl";
import { LanguageSwitcher } from "../features/language/index.ts";

/** `/`: the stations of the pilot area on a map. */
export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const t = useTranslations("system");
  return (
    <main className="flex h-dvh flex-col">
      <header className="flex items-center gap-4 px-4 py-2">
        <h1 className="text-xl font-semibold">Korsa</h1>
        <Link to="/system" className="ms-auto text-sm text-fg-muted hover:text-fg">
          {t("title")}
        </Link>
        <LanguageSwitcher />
      </header>
    </main>
  );
}
