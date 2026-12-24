import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useTranslations } from "use-intl";
import { LanguageSwitcher } from "../features/language/index.ts";
import { healthQuery, SystemStatus } from "../features/system/index.ts";
import { ThemePicker } from "../features/theme/index.ts";

/** `/system`: whether the API is up, the theme and the language. Reached from the map. */
export const Route = createFileRoute("/system")({
  // Starts the request on hover or navigation without holding the render: the page shows a
  // skeleton until it answers.
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(healthQuery);
  },
  component: System,
});

function System() {
  const t = useTranslations("system");
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-8 p-8">
      <Link
        to="/"
        className="flex items-center gap-1.5 self-start text-sm text-fg-muted hover:text-fg"
      >
        <ArrowLeft aria-hidden className="size-4 rtl:rotate-180" />
        {t("backToMap")}
      </Link>
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Korsa</h1>
        <LanguageSwitcher />
      </header>
      <SystemStatus />
      <ThemePicker />
    </main>
  );
}
