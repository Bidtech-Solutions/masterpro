import { Briefcase, Camera, MapPin, PlayCircle, ThumbsUp, type LucideIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { Logo } from "@/components/common/logo";
import { MailSolidIcon, PhoneSolidIcon } from "@/components/common/solid-icons";
import { popularDistricts, serviceCity } from "@/config/locations";
import { footerPropertyLinks } from "@/config/navigation";
import { site } from "@/config/site";

const socialIcons: Record<string, LucideIcon> = {
  Instagram: Camera,
  Facebook: ThumbsUp,
  LinkedIn: Briefcase,
  YouTube: PlayCircle,
};

const linkClass = "text-slate-300 text-sm hover:text-white transition-colors";

/** Tautan ke katalog di website publik (host berbeda, jadi tautan absolut dengan prefix bahasa). */
function webUrl(path: string, query?: Record<string, string>) {
  const qs = query ? `?${new URLSearchParams(query).toString()}` : "";
  return `${site.webUrl}/${site.webLocale}${path}${qs}`;
}

/** Footer landing agen: tampilan dan isi mengikuti mega footer website utama (WEB-G-02). */
export async function LandingFooter() {
  const t = await getTranslations("landing");
  const year = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-[#0F1E36] bg-[#07132B] pt-16 pb-12 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 border-b border-[#0F1E36] pb-12 lg:grid-cols-12 lg:gap-10">
          {/* Kolom 1: Profil Perusahaan & Kontak */}
          <div className="col-span-2 space-y-4 lg:col-span-4">
            <div className="flex items-center gap-2">
              <Logo variant="white" className="h-11 sm:h-12" />
            </div>
            <p className="max-w-sm pr-4 text-sm leading-relaxed text-slate-300">{t("footerTagline")}</p>

            <address className="space-y-2.5 pt-2 text-sm text-slate-300 not-italic">
              <p className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-blue-500" aria-hidden />
                <a
                  href={site.contact.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-white"
                >
                  {site.contact.address}
                </a>
              </p>
              <p className="flex items-center gap-2.5">
                <PhoneSolidIcon className="size-4 shrink-0 text-blue-500" />
                <a href={site.contact.phoneHref} className="transition-colors hover:text-white">
                  {site.contact.phone}
                </a>
                <span className="text-slate-500">/</span>
                <a
                  href={`https://wa.me/${site.contact.whatsappAdmin}`}
                  className="transition-colors hover:text-white"
                >
                  {site.contact.whatsappDisplay}
                </a>
              </p>
              <p className="flex items-center gap-2.5">
                <MailSolidIcon className="size-4 shrink-0 text-blue-500" />
                <a href={`mailto:${site.contact.email}`} className="transition-colors hover:text-white">
                  {site.contact.email}
                </a>
              </p>
            </address>

            <div className="flex items-center gap-2.5 pt-2">
              {site.social.map((s) => {
                const Icon = socialIcons[s.name] ?? Briefcase;
                return (
                  <a
                    key={s.name}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t("footerSocial", { name: s.name })}
                    className="flex size-9 items-center justify-center rounded-full bg-[#0F1E36] text-blue-400 transition-colors hover:bg-blue-600 hover:text-white"
                  >
                    <Icon className="size-4" aria-hidden />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Kolom 2: Tipe Properti */}
          <div className="lg:col-span-3">
            <FooterColumn title={t("footerPropertyTypes")}>
              {footerPropertyLinks.map((l) => (
                <li key={l.label}>
                  <a href={webUrl("/properties", l.query)} className={linkClass}>
                    {t(l.label)}
                  </a>
                </li>
              ))}
            </FooterColumn>
          </div>

          {/* Kolom 3: Area Populer */}
          <div className="lg:col-span-2">
            <FooterColumn title={t("footerPopularAreas", { city: serviceCity.shortName })}>
              {popularDistricts.map((d) => (
                <li key={d}>
                  <a href={webUrl("/properties", { q: d })} className={linkClass}>
                    {d}
                  </a>
                </li>
              ))}
            </FooterColumn>
          </div>

          {/* Kolom 4: Perusahaan */}
          <div className="col-span-2 sm:col-span-1 lg:col-span-3">
            <FooterColumn title={t("footerCompany")}>
              <li>
                <a href={webUrl("")} className={linkClass}>
                  {t("footerHome")}
                </a>
              </li>
              <li>
                <a href={webUrl("/properties")} className={linkClass}>
                  {t("footerProperties")}
                </a>
              </li>
              <li>
                <a href="#atas" className={linkClass}>
                  {t("footerAgentProgram")}
                </a>
              </li>
              <li>
                <a
                  href={`https://wa.me/${site.contact.whatsappAdmin}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  {t("footerContactOffice")}
                </a>
              </li>
              <li>
                <a href="/dashboard/login" className={linkClass}>
                  {t("footerLogin")}
                </a>
              </li>
            </FooterColumn>
          </div>
        </div>

        <p className="pt-8 text-center text-xs text-slate-400 sm:text-left sm:text-sm">
          {t("footerCopyright", { year })}
        </p>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="mb-4 text-base font-bold text-white">{title}</h3>
      <ul className="space-y-2.5">{children}</ul>
    </div>
  );
}
