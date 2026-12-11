import { getTranslations } from "next-intl/server";

import { RegisterLink } from "./register-link";

const steps = ["registerStep1", "registerStep2", "registerStep3"] as const;

/** Konten wajib 5 (A3/A4): ajakan Daftar → WhatsApp admin dengan template pesan terisi. */
export async function RegisterSection() {
  const t = await getTranslations("landing");
  return (
    <section id="daftar" className="scroll-mt-6 bg-white py-14 lg:py-18">
      <div className="container-page" data-landing-reveal>
        <div className="relative overflow-hidden rounded-xl bg-navy-900 p-6 text-white sm:p-8 lg:p-11">
          <div
            className="absolute inset-0 bg-linear-to-br from-navy-950 via-navy-900 to-blue-700/70"
            aria-hidden
          />
          <div className="relative z-10 grid gap-8 md:grid-cols-2 md:items-center">
            <div>
              <h2 className="font-display text-[clamp(1.75rem,4vw,2.7rem)] leading-tight font-extrabold tracking-tight">
                {t("registerTitle")}
              </h2>
              <p className="mt-3 max-w-md text-base leading-relaxed text-blue-100">{t("registerText")}</p>
              <RegisterLink
                icon
                className="mt-5 min-h-12 rounded-full bg-sky-300 px-6 py-3 text-sm text-navy-950 hover:bg-blue-100 focus-visible:outline-white"
              >
                {t("registerCta")}
              </RegisterLink>
            </div>
            <ol className="space-y-2.5">
              {steps.map((key, i) => (
                <li
                  key={key}
                  className="flex items-center gap-3 rounded-md border border-white/15 bg-white/10 px-3 py-3 sm:px-4"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sky-300 font-display text-sm font-extrabold text-navy-950">
                    {i + 1}
                  </span>
                  <span className="text-body text-slate-100">{t(key)}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
