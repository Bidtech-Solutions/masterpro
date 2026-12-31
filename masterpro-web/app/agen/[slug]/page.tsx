import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { FaWhatsapp } from "react-icons/fa6";
import { LuBuilding2, LuHouse, LuSearchX } from "react-icons/lu";

import { Pagination } from "@/components/pagination";
import { PropertyCard } from "@/components/property-card";
import { getPublicAgentProfile, listPublicProperties, webQueryToApi } from "@/lib/api-server";
import { agentListingPageSize, paths, serviceCity, site } from "@/lib/config";
import { buildMetadata } from "@/lib/seo";
import { initials, whatsappUrl } from "@/lib/utils";
import type { PublicAgentProfile } from "@/types/property";

import { AgentListingToolbar } from "./page-client";

// Profil dan listing dibaca langsung dari API (tanpa cache), sama seperti halaman Agen dan katalog.
export const dynamic = "force-dynamic";

/** Identitas tampil: kantor memakai nama, logo, dan WhatsApp admin dari lib/config.ts (API.md §7.12). */
function contact(profile: PublicAgentProfile) {
  const isCompany = profile.kind === "company";
  return {
    isCompany,
    name: isCompany ? site.name : profile.name,
    whatsappNumber: profile.whatsapp_number ?? site.contact.whatsappAdmin,
  };
}

export async function generateMetadata({ params }: PageProps<"/agen/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const profile = await getPublicAgentProfile(slug);
  if (!profile) return {};
  const t = await getTranslations("seo");
  const { name } = contact(profile);
  return buildMetadata({
    path: paths.agent(profile.slug),
    title: t("agentProfileTitle", { name }),
    description: t("agentProfileDescription", { name, count: profile.listing_counts.total }),
  });
}

/** Profil agen / kantor dan listing tayangnya (PRD §5.5.1 WEB-AG-02, DESIGN.md §7.1 Profil agen). */
export default async function AgentProfilePage({ params, searchParams }: PageProps<"/agen/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const profile = await getPublicAgentProfile(slug);
  if (!profile) notFound();

  const page = Number([sp.page].flat()[0]);
  const { q: rawQ, sort } = webQueryToApi(sp);
  const q = rawQ?.trim().slice(0, 100) || undefined;
  const listings = await listPublicProperties({
    agent: profile.kind === "company" ? "company" : (profile.id ?? undefined),
    city: serviceCity.slug,
    q,
    sort,
    page: Number.isInteger(page) && page > 1 ? page : undefined,
    per_page: agentListingPageSize,
  });
  const items = listings?.data ?? [];
  const meta = listings?.meta;
  const t = await getTranslations("agents");
  const tp = await getTranslations("properties");
  const { name } = contact(profile);

  return (
    <>
      <ProfileHeader profile={profile} />
      <section className="container-page py-12 md:py-16">
        {items.length > 0 || q ? (
          <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <h2 className="font-display text-2xl font-extrabold text-navy-900">{t("propertiesBy", { name })}</h2>
            <AgentListingToolbar pathname={paths.agent(profile.slug)} q={q ?? ""} sort={sort ?? "newest"} />
          </div>
        ) : null}
        {items.length > 0 ? (
          <>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {items.map((p, i) => (
                <PropertyCard key={p.id} property={p} priority={i < 3} />
              ))}
            </div>
            {meta && meta.total_pages > 1 ? (
              <Pagination
                pathname={paths.agent(profile.slug)}
                page={meta.page}
                totalPages={meta.total_pages}
                searchParams={sp}
                label={tp("pagination")}
              />
            ) : null}
          </>
        ) : q ? (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <LuSearchX className="mb-5 size-14 text-slate-400" aria-hidden />
            <p className="mb-2 font-display text-2xl font-bold text-navy-900">{t("noMatchTitle")}</p>
            <p className="mb-6 max-w-full break-words text-slate-500">{t("noMatchHint", { q })}</p>
            <Link
              href={paths.agent(profile.slug)}
              scroll={false}
              className="inline-flex rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-600 hover:text-blue-600"
            >
              {t("resetSearch")}
            </Link>
          </div>
        ) : (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <LuBuilding2 className="mb-5 size-14 text-slate-400" aria-hidden />
            <p className="mb-2 font-display text-2xl font-bold text-navy-900">{t("emptyTitle")}</p>
            <p className="mb-6 text-slate-500">{t("emptyHint")}</p>
            <Link
              href={paths.home}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-600 hover:text-blue-600"
            >
              <LuHouse className="size-4" aria-hidden />
              {t("backHome")}
            </Link>
          </div>
        )}
      </section>
    </>
  );
}

/** Pita profil: foto, nama & peran, kotak Listing/Jual/Sewa, dan tombol WhatsApp. */
function ProfileHeader({ profile }: { profile: PublicAgentProfile }) {
  const t = useTranslations("agents");
  const tc = useTranslations("common");
  const { isCompany, name, whatsappNumber } = contact(profile);
  const stats = [
    { label: t("statListing"), value: profile.listing_counts.total },
    { label: t("statSale"), value: profile.listing_counts.sale },
    { label: t("statRent"), value: profile.listing_counts.rent },
  ];
  return (
    <section className="relative overflow-hidden border-b border-slate-100 bg-white">
      {/* Bidang diagonal gradien biru di sisi kanan (DESIGN.md §7.1 Profil agen). */}
      <div
        aria-hidden
        className="absolute inset-y-0 right-0 hidden w-1/2 bg-gradient-to-br from-blue-50 to-blue-100 [clip-path:polygon(25%_0,100%_0,100%_100%,0_100%)] lg:block"
      />
      <div className="container-page relative flex flex-col items-center gap-8 py-12 text-center lg:flex-row lg:items-center lg:gap-12 lg:text-left">
        <span className="relative grid size-44 shrink-0 place-items-center overflow-hidden rounded-full bg-blue-50 font-display text-5xl font-bold text-blue-700 shadow-card-hover ring-8 ring-white sm:size-56">
          {isCompany ? (
            <Image src={site.logo} alt="" fill sizes="224px" className="object-contain p-6" priority />
          ) : profile.photo_url ? (
            <Image
              unoptimized
              src={profile.photo_url}
              alt={tc("agentPhotoAlt", { name })}
              fill
              sizes="224px"
              className="object-cover"
              priority
            />
          ) : (
            <span aria-hidden>{initials(name)}</span>
          )}
        </span>
        <div className="min-w-0 flex-1 space-y-2">
          <h1 className="font-display text-3xl font-extrabold break-words text-navy-900 md:text-4xl">{name}</h1>
          <p className="text-lg text-slate-600">{isCompany ? t("officeRole") : t("agentRole")}</p>
          <p className="text-lg text-slate-600">{serviceCity.name}</p>
        </div>
        <div className="w-full max-w-sm space-y-3 lg:w-80">
          <dl className="grid grid-cols-3 gap-3">
            {stats.map((s) => (
              <div
                key={s.label}
                className="flex flex-col-reverse rounded-2xl border border-slate-100 bg-white px-2 py-4 text-center shadow-card"
              >
                <dt className="text-sm text-slate-500">{s.label}</dt>
                <dd className="font-display text-3xl font-extrabold text-navy-900">{s.value}</dd>
              </div>
            ))}
          </dl>
          <a
            href={whatsappUrl(whatsappNumber, t("whatsappMessage", { name }))}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={tc("whatsappAgent", { name })}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#1FB457] active:scale-95"
          >
            <FaWhatsapp className="size-5" aria-hidden />
            {tc("whatsapp")}
          </a>
        </div>
      </div>
    </section>
  );
}
