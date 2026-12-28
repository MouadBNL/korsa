import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslations } from "use-intl";
import { LanguageSwitcher } from "../features/language/index.ts";
import { readLink, StationExplorer, stationsQuery, writeLink } from "../features/stations/index.ts";

/** `/`: the stations of the pilot area on a map. The address holds its position and the open station. */
export const Route = createFileRoute("/")({
  validateSearch: (search) => writeLink(readLink(search)),
  // Starts the request without holding the page back. A failure stays on the query.
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(stationsQuery);
  },
  component: Home,
});

function Home() {
  const t = useTranslations("system");
  return (
    // As tall as the screen. On a very short one it scrolls instead: a lower map can't fit an area.
    <main className="flex h-dvh min-h-128 flex-col sm:min-h-80">
      <header className="flex items-center gap-4 px-4 py-2">
        <h1 className="text-xl font-semibold">Korsa</h1>
        <Link to="/system" className="ms-auto text-sm text-fg-muted hover:text-fg">
          {t("title")}
        </Link>
        <LanguageSwitcher />
      </header>
      <StationExplorer />
    </main>
  );
}
