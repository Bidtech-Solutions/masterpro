import { CircleUserRound, MapPin, UserRoundPlus } from "lucide-react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { RegisterLink } from "./register-link";

const registrationDetails = [
  { label: "heroRegistrationName", Icon: CircleUserRound },
  { label: "heroRegistrationCity", Icon: MapPin },
  { label: "heroRegistrationSponsor", Icon: UserRoundPlus },
] as const;

export async function Hero() {
  const t = await getTranslations("landing");

  return (
    <section id="atas" className="relative isolate overflow-hidden bg-navy-950 text-white">
      <Image
        src="/images/agent-hero.webp"
        alt=""
        fill
        preload
        sizes="100vw"
        className="object-cover object-[60%_center] lg:object-[center_52%]"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-linear-to-r from-navy-950/95 via-navy-950/60 to-navy-950/15"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-linear-to-b from-navy-950/80 via-transparent to-navy-950/35"
      />

      <div className="relative container-page grid gap-9 pt-28 pb-10 sm:pt-32 sm:pb-14 lg:min-h-[36.5rem] lg:grid-cols-[minmax(0,1fr)_minmax(20rem,24rem)] lg:items-center lg:gap-14">
        <div data-landing-intro="copy">
          <p className="flex w-fit items-center gap-2 rounded-full border border-sky-300/25 bg-navy-900/70 px-3.5 py-1.5 text-sm font-semibold text-blue-100">
            <MapPin className="size-4 shrink-0 text-sky-300" aria-hidden />
            {t("heroEyebrow")}
          </p>
          <h1 className="mt-4 font-display text-[clamp(2.125rem,9vw,3.25rem)] leading-[1.06] font-extrabold tracking-[-0.045em] sm:text-[clamp(3.25rem,5.8vw,4.6rem)]">
            {t("heroTitleLead")} <span className="block text-sky-300">{t("heroTitleAccent")}</span>
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-100 sm:text-lg">
            {t("heroSubtitle")}
          </p>
          <a
            href="#program"
            className="landing-action mt-7 inline-flex min-h-12 items-center justify-center rounded-full bg-sky-300 px-6 text-sm font-bold text-navy-950 hover:bg-blue-100 focus-visible:outline-white"
          >
            {t("heroExploreProgram")}
          </a>
        </div>

        <aside
          aria-labelledby="hero-registration-heading"
          data-landing-intro="card"
          className="rounded-xl bg-white p-5 text-navy-950 shadow-popover sm:p-7"
        >
          <h2
            id="hero-registration-heading"
            className="font-display text-2xl leading-tight font-extrabold tracking-tight"
          >
            {t("heroRegistrationTitle")}
          </h2>
          <p className="mt-2 text-base leading-relaxed text-slate-600">{t("heroRegistrationText")}</p>
          <ul className="mt-4 divide-y divide-slate-200 rounded-lg bg-blue-50 px-4">
            {registrationDetails.map(({ label, Icon }) => (
              <li
                key={label}
                className="flex min-h-11 items-center gap-3 py-2 text-sm font-semibold text-navy-900"
              >
                <Icon className="size-4 shrink-0 text-blue-700" aria-hidden />
                {t(label)}
              </li>
            ))}
          </ul>
          <RegisterLink
            icon
            className="mt-5 min-h-12 w-full rounded-full bg-blue-700 px-4 py-3 text-sm text-white hover:bg-navy-800"
          >
            {t("heroCtaRegister")}
          </RegisterLink>
        </aside>
      </div>
    </section>
  );
}
