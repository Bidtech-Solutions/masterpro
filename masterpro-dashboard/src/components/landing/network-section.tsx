import { Share2, TrendingUp } from "lucide-react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { commissionExample, commissionRates, sharingThreshold } from "@/config/commission";
import { formatRupiah } from "@/lib/format";

import { SectionHeading } from "./section-heading";

export async function NetworkSection() {
  const t = await getTranslations("landing");

  return (
    <section id="jaringan" className="scroll-mt-6 bg-white py-14 lg:py-18">
      <div className="container-page grid gap-8 lg:grid-cols-2 lg:items-center lg:gap-14" data-landing-reveal>
        <div>
          <SectionHeading title={t("networkTitle")} intro={t("networkIntro")} />
          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            <article className="rounded-lg border border-blue-100 p-4 sm:p-5">
              <Share2 className="size-5 text-blue-700" aria-hidden />
              <h3 className="mt-2 font-display font-extrabold text-navy-900">{t("networkReferralTitle")}</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                {t("networkReferralText", { percent: commissionRates.referral })}
              </p>
            </article>
            <article className="rounded-lg border border-blue-100 p-4 sm:p-5">
              <TrendingUp className="size-5 text-blue-700" aria-hidden />
              <h3 className="mt-2 font-display font-extrabold text-navy-900">{t("networkSharingTitle")}</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                {t("networkSharingText", {
                  percent: commissionRates.sharing,
                  threshold: formatRupiah(sharingThreshold),
                })}
              </p>
            </article>
          </div>
          <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm leading-relaxed text-navy-900">
            {t("networkExample", {
              referral: formatRupiah(commissionExample.leaderReferral),
              sharing: formatRupiah(commissionExample.leaderSharing),
            })}
          </p>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-blue-50">
          <Image
            src="/images/agent-network.webp"
            alt={t("networkImageAlt")}
            fill
            sizes="(min-width: 1280px) 575px, (min-width: 1024px) 46vw, 100vw"
            className="object-cover"
          />
        </div>
      </div>
    </section>
  );
}
