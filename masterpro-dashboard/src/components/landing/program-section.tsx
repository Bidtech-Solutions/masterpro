import { BadgeCheck, Rocket } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { UserSolidIcon } from "@/components/common/solid-icons";

import { SectionHeading } from "./section-heading";

const items = [
  { key: "programFreelance", Icon: UserSolidIcon },
  { key: "programLicense", Icon: BadgeCheck },
  { key: "programInhouse", Icon: Rocket },
] as const;

/** Konten wajib 1 (A3): program agen — freelance di bawah lisensi MasterPro, jalur promosi in-house. */
export async function ProgramSection() {
  const t = await getTranslations("landing");
  return (
    <section id="program" className="scroll-mt-6 bg-white py-14 lg:py-18">
      <div className="container-page" data-landing-reveal>
        <SectionHeading title={t("programTitle")} intro={t("programIntro")} />
        <ul className="mt-7 grid gap-4 md:grid-cols-3 lg:gap-5">
          {items.map(({ key, Icon }) => (
            <li key={key} className="rounded-lg border border-blue-100 bg-white p-5 shadow-card sm:p-6">
              <span className="grid size-11 place-items-center rounded-md bg-blue-50 text-blue-700">
                <Icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-4 font-display text-h3 font-extrabold text-navy-900">{t(`${key}Title`)}</h3>
              <p className="mt-2 text-body text-slate-600">{t(`${key}Text`)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
