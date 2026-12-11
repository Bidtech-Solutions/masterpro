import {
  BadgeCheck,
  GraduationCap,
  Handshake,
  Landmark,
  Network,
  ScrollText,
  type LucideIcon,
} from "lucide-react";
import { getTranslations } from "next-intl/server";

import { facilityKeys } from "@/config/commission";

import { SectionHeading } from "./section-heading";

const icons: Record<(typeof facilityKeys)[number], LucideIcon> = {
  notary: ScrollText,
  banking: Landmark,
  transaction: Handshake,
  license: BadgeCheck,
  training: GraduationCap,
  connections: Network,
};

const titles = {
  notary: "facilityNotaryTitle",
  banking: "facilityBankingTitle",
  transaction: "facilityTransactionTitle",
  license: "facilityLicenseTitle",
  training: "facilityTrainingTitle",
  connections: "facilityConnectionsTitle",
} as const;

const texts = {
  notary: "facilityNotaryText",
  banking: "facilityBankingText",
  transaction: "facilityTransactionText",
  license: "facilityLicenseText",
  training: "facilityTrainingText",
  connections: "facilityConnectionsText",
} as const;

/** Konten wajib 4 (A3): fasilitas dari management fee (notaris, perbankan, proses jual beli, lisensi, training, koneksi). */
export async function FacilitiesSection() {
  const t = await getTranslations("landing");
  return (
    <section id="fasilitas" className="scroll-mt-6 border-y border-blue-100 bg-blue-50/70 py-14 lg:py-18">
      <div className="container-page" data-landing-reveal>
        <SectionHeading title={t("facilitiesTitle")} intro={t("facilitiesIntro")} />
        <ul className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {facilityKeys.map((key) => {
            const Icon = icons[key];
            return (
              <li key={key} className="flex gap-4 rounded-lg border border-blue-100 bg-white p-5">
                <Icon className="mt-1 size-5 shrink-0 text-blue-700" aria-hidden />
                <div>
                  <h3 className="font-display font-bold text-navy-900">{t(titles[key])}</h3>
                  <p className="mt-1 text-base text-slate-600">{t(texts[key])}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
