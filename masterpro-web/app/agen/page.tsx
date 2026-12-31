import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { FaWhatsapp } from "react-icons/fa6";

import { getPublicAgents } from "@/lib/api-server";
import { companyAgentSlug, paths, site } from "@/lib/config";
import { buildMetadata } from "@/lib/seo";
import { initials, whatsappUrl } from "@/lib/utils";
import type { ListingCounts } from "@/types/property";

// Data agen dibaca langsung dari API (tanpa cache), sama seperti katalog.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("seo");
  return buildMetadata({ path: paths.agents, title: t("agentsTitle"), description: t("agentsDescription") });
}

/** Halaman Agen: direktori agen aktif + jumlah listing jual/sewa (PRD §5.5.1, WEB-AG-01..03). */
export default async function AgentsPage() {
  const t = await getTranslations("agents");
  const directory = await getPublicAgents();
  return (
    <section className="bg-slate-50">
      <div className="container-page py-12 md:py-16">
        <header className="mb-10 max-w-2xl space-y-3">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-navy-900 md:text-4xl">
            {t("title")} <span className="font-accent font-normal text-blue-600 italic">{t("titleAccent")}</span>
          </h1>
          <p className="text-base leading-relaxed text-slate-600">{t("subtitle")}</p>
        </header>
        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <li>
            <AgentCard
              name={site.name}
              role={t("officeRole")}
              photo={{ kind: "logo" }}
              counts={directory.company_listing_counts}
              whatsappNumber={site.contact.whatsappAdmin}
              profileHref={paths.agent(companyAgentSlug)}
            />
          </li>
          {directory.agents.map((agent) => (
            <li key={agent.id}>
              <AgentCard
                name={agent.name}
                role={t("agentRole")}
                photo={agent.photo_url ? { kind: "photo", url: agent.photo_url } : { kind: "initials" }}
                counts={agent.listing_counts}
                whatsappNumber={agent.whatsapp_number}
                profileHref={paths.agent(agent.slug)}
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

type AgentPhoto = { kind: "logo" } | { kind: "photo"; url: string } | { kind: "initials" };

/** Kartu agen (DESIGN.md §7.1 Agen): foto, nama, jumlah listing jual/sewa, WhatsApp, dan Lihat info agen. */
function AgentCard({
  name,
  role,
  photo,
  counts,
  whatsappNumber,
  profileHref,
}: {
  name: string;
  role: string;
  photo: AgentPhoto;
  counts: ListingCounts;
  whatsappNumber: string;
  profileHref: string;
}) {
  const t = useTranslations("agents");
  const tc = useTranslations("common");
  return (
    <article className="flex h-full flex-col items-center rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-card transition-shadow hover:shadow-card-hover">
      <span className="relative mb-4 grid size-20 shrink-0 place-items-center overflow-hidden rounded-full bg-blue-50 text-xl font-bold text-blue-700 ring-4 ring-blue-100">
        {photo.kind === "logo" ? (
          <Image src={site.logo} alt="" fill sizes="80px" className="object-contain p-2" />
        ) : photo.kind === "photo" ? (
          <Image
            unoptimized
            src={photo.url}
            alt={tc("agentPhotoAlt", { name })}
            fill
            sizes="80px"
            className="object-cover"
          />
        ) : (
          <span aria-hidden>{initials(name)}</span>
        )}
      </span>
      <h2 className="font-display text-lg font-bold break-words text-navy-900">{name}</h2>
      <p className="text-sm text-slate-500">{role}</p>
      <dl className="mt-4 grid w-full grid-cols-2 gap-2">
        {[
          { label: t("listingSale"), value: counts.sale },
          { label: t("listingRent"), value: counts.rent },
        ].map((c) => (
          <div key={c.label} className="flex flex-col-reverse rounded-lg bg-blue-50 px-2 py-2.5">
            <dt className="text-xs text-slate-600">{c.label}</dt>
            <dd className="font-display text-xl font-extrabold text-navy-900">{c.value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-auto flex w-full flex-col gap-2 pt-6">
        <a
          href={whatsappUrl(whatsappNumber, t("whatsappMessage", { name }))}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={tc("whatsappAgent", { name })}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#25D366] px-4 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#1FB457] active:scale-95"
        >
          <FaWhatsapp className="size-4" aria-hidden />
          {tc("whatsapp")}
        </a>
        <Link
          href={profileHref}
          className="inline-flex h-10 items-center justify-center rounded-lg border border-blue-200 px-4 text-sm font-bold text-blue-700 transition-colors hover:border-blue-600 hover:bg-blue-50"
        >
          {t("seeAgentInfo")}
        </Link>
      </div>
    </article>
  );
}
