import { getTranslations } from "next-intl/server";

import { CommissionSimulator } from "./commission-simulator";
import { SectionHeading } from "./section-heading";

/** B9: simulator komisi interaktif. Hasil berasal dari backend (satu sumber rumus). */
export async function SimulatorSection() {
  const t = await getTranslations("landing");
  return (
    <section id="simulator" className="scroll-mt-6 bg-white py-14 lg:py-18">
      <div className="container-page space-y-7" data-landing-reveal>
        <SectionHeading title={t("simulatorTitle")} intro={t("simulatorIntro")} />
        <CommissionSimulator />
      </div>
    </section>
  );
}
