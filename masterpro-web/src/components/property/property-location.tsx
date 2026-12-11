import { MapPin } from "lucide-react";
import { useTranslations } from "next-intl";

interface Props {
  address: string | null;
  district: string | null;
  cityName: string;
  provinceName: string;
}

/** Kartu lokasi di detail properti: alamat lengkap saja, tanpa peta (PRD WEB-D-08). */
export function PropertyLocation({ address, district, cityName, provinceName }: Props) {
  const t = useTranslations("propertyDetail");
  const place = [district, cityName, provinceName].filter(Boolean).join(", ");

  return (
    <section
      aria-labelledby="property-location-title"
      className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm md:p-8"
    >
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
          <MapPin className="size-5" aria-hidden />
        </div>
        <div className="min-w-0">
          <h2 id="property-location-title" className="font-display text-xl font-bold text-navy-900">
            {t("addressTitle")}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{address ? `${address}, ${place}` : place}</p>
        </div>
      </div>
    </section>
  );
}
