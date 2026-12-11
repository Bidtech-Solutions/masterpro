import { ClipboardList, Handshake, KeyRound } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { commissionExample, commissionRates } from "@/config/commission";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";

import { SectionHeading } from "./section-heading";

export async function CommissionSection() {
  const t = await getTranslations("landing");
  const example = commissionExample;
  const cards = [
    {
      Icon: ClipboardList,
      title: t("commissionListingTitle"),
      description: t("commissionListingText", { percent: commissionRates.listingOfGross }),
      amount: example.listing.agent,
    },
    {
      Icon: Handshake,
      title: t("commissionClosingTitle"),
      description: t("commissionClosingText", { percent: commissionRates.closingOfGross }),
      amount: example.closing.agent,
    },
    {
      Icon: KeyRound,
      title: t("commissionBothTitle"),
      description: t("commissionBothText", { percent: commissionRates.agent }),
      amount: example.agentBoth,
      highlight: true,
    },
  ];

  return (
    <section id="komisi" className="scroll-mt-6 border-y border-blue-100 bg-blue-50/70 py-14 lg:py-18">
      <div className="container-page" data-landing-reveal>
        <SectionHeading
          title={t("commissionTitle")}
          intro={t("commissionIntro", { gross: commissionRates.gross, agent: commissionRates.agent })}
        />
        <ul className="mt-7 grid gap-4 md:grid-cols-3 lg:gap-5">
          {cards.map(({ Icon, title, description, amount, highlight }) => (
            <li
              key={title}
              className={cn(
                "flex flex-col rounded-lg border p-5 sm:p-6",
                highlight
                  ? "border-navy-800 bg-navy-900 text-white"
                  : "border-blue-100 bg-white text-navy-900 shadow-card",
              )}
            >
              <span
                className={cn(
                  "grid size-11 place-items-center rounded-md",
                  highlight ? "bg-white/15 text-sky-300" : "bg-blue-50 text-blue-700",
                )}
              >
                <Icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-4 font-display text-h3 font-extrabold">{title}</h3>
              <p className={cn("mt-2 flex-1 text-base", highlight ? "text-blue-100" : "text-slate-600")}>
                {description}
              </p>
              <p
                className={cn(
                  "mt-5 border-t pt-4 font-display text-price-lg font-extrabold tracking-tight tabular-nums",
                  highlight ? "border-white/20 text-sky-300" : "border-blue-100 text-blue-700",
                )}
              >
                {formatRupiah(amount)}
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-5 max-w-4xl text-sm leading-relaxed text-slate-600">{t("commissionDisclaimer")}</p>
      </div>
    </section>
  );
}
