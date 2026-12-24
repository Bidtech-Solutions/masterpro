import Image from "next/image";
import { useTranslations } from "next-intl";

import { site } from "@/lib/config";
import { cn } from "@/lib/utils";
import type { PropertyDetailAgent } from "@/types/property";

/**
 * Identitas kontak listing. Listing perusahaan (tanpa agen) memakai nama MasterPro dan WhatsApp admin
 * dari `lib/config.ts` (API.md §4.3, PRD WEB-H-07), sama di kartu dan halaman detail.
 */
function agentContact(agent: PropertyDetailAgent | null | undefined) {
  return {
    isCompany: !agent?.agent_code,
    name: agent?.name || "MasterPro",
    whatsappNumber: agent?.whatsapp_number || site.contact.whatsappAdmin,
  };
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/**
 * Foto agen bulat 48 px yang dipakai kartu properti dan detail properti: logo MasterPro untuk listing
 * perusahaan, foto profil akun agen, atau inisial nama bila agen belum punya foto (DESIGN.md §6.3).
 */
function AgentAvatar({ agent, className }: { agent: PropertyDetailAgent | null | undefined; className?: string }) {
  const t = useTranslations("common");
  const { isCompany, name } = agentContact(agent);
  return (
    <span
      className={cn(
        "relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-blue-50 text-sm font-bold text-blue-700 ring-2 ring-blue-100",
        className,
      )}
    >
      {isCompany ? (
        <Image src={site.logo} alt="" fill sizes="48px" className="object-contain p-1.5" />
      ) : agent?.photo_url ? (
        <Image
          unoptimized
          src={agent.photo_url}
          alt={t("agentPhotoAlt", { name })}
          fill
          sizes="48px"
          className="object-cover"
        />
      ) : (
        <span aria-hidden>{initials(name)}</span>
      )}
    </span>
  );
}

export { AgentAvatar, agentContact };
