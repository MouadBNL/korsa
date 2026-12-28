import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useTranslations } from "use-intl";

export type PageProblemProps = {
  /** No such address, or a page that failed: its code did not download, or it has a defect. */
  problem: "notFound" | "notLoaded";
};

/** In the place of a page that can't show, instead of the router's own words, which are English. */
export function PageProblem({ problem }: PageProblemProps) {
  const t = useTranslations();
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-8">
      <h1 className="text-2xl font-semibold">Korsa</h1>
      <p role="alert">{t(`page.${problem}`)}</p>
      <Link
        to="/"
        // After a failure, from a clean start: the map's page may be the one that failed.
        reloadDocument={problem === "notLoaded"}
        className="flex items-center gap-1.5 self-start underline hover:text-fg-muted"
      >
        <ArrowLeft aria-hidden className="size-4 rtl:rotate-180" />
        {t("system.backToMap")}
      </Link>
    </main>
  );
}
