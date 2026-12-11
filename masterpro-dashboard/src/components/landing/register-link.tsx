import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { PhoneSolidIcon } from "@/components/common/solid-icons";
import { site } from "@/config/site";
import { whatsappUrl } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

interface Props {
  children: ReactNode;
  className?: string;
  /** Tampilkan ikon WhatsApp di depan teks. */
  icon?: boolean;
}

/**
 * Tautan Daftar → WhatsApp admin dengan pesan template terisi (A4, PRD §7.6):
 * "Halo Admin MasterPro, saya ingin mendaftar menjadi agen. Nama: … Domisili: … Sponsor (jika ada): …".
 * Nomor admin dari `config/site.ts` ([KONFIRMASI KLIEN]).
 */
export async function RegisterLink({ children, className, icon = false }: Props) {
  const t = await getTranslations("landing");
  return (
    <a
      href={whatsappUrl(site.contact.whatsappAdmin, t("whatsappMessage"))}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "landing-action inline-flex items-center justify-center gap-2 rounded-md font-display font-bold",
        className,
      )}
    >
      {icon ? <PhoneSolidIcon className="size-5" /> : null}
      {children}
    </a>
  );
}
