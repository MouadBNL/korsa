import type { Station } from "@korsa/domain";
import type { ReactNode } from "react";
import { useFormatter, useTranslations } from "use-intl";
import { coordinatesOf, otherNames } from "../model/station.ts";
import { TaxiTypeDot } from "./taxi-type-dot.tsx";

/** What the source says about a station, and how far to trust it. Skips what the source lacks. */
export function StationDetails({ station }: { station: Station }) {
  const t = useTranslations("stations");
  const format = useFormatter();
  return (
    <>
      <p className="rounded-md border border-line-strong px-2.5 py-1.5">{t("card.unverified")}</p>
      <dl className="mt-3 flex flex-col gap-2">
        <Field label={t("card.taxiType")}>
          <span className="flex items-center gap-2">
            <TaxiTypeDot type={station.taxiType} />
            {t(`card.type.${station.taxiType}`)}
          </span>
        </Field>
        {otherNames(station).map(({ language, name }) => (
          <Field key={language} label={t(`card.name.${language}`)}>
            <bdi lang={language}>{name}</bdi>
          </Field>
        ))}
        <Field label={t("card.city")}>{t(`area.${station.city}`)}</Field>
        {station.nearbyStreet === null ? null : (
          <Field label={t("card.nearbyStreet")}>
            <bdi>{station.nearbyStreet}</bdi>
          </Field>
        )}
        <Field label={t("card.coordinates")}>
          <bdi dir="ltr">{coordinatesOf(station.position)}</bdi>
        </Field>
        <Field label={t("card.position")}>
          {t(`card.positionSource.${station.positionSource}`)}
        </Field>
        <Field label={t("card.editedOn")}>
          {/* A day without a time: in another time zone it could show the day before. */}
          {format.dateTime(new Date(station.editedOn), { dateStyle: "long", timeZone: "UTC" })}
        </Field>
      </dl>
      <a href={station.osmUrl} className="mt-3 inline-block underline hover:text-fg-muted">
        {t("card.osmRecord")}
      </a>
    </>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-fg-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
