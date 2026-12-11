import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";

import "@/styles/globals.css";

import { site } from "@/config/site";
import { fontVariables } from "@/lib/fonts";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "Program Agen MasterPro", template: "%s | MasterPro" },
  description: "Bergabung menjadi agen properti MasterPro.",
};

/** Root layout landing page program agen (PRD §6.7, §12.2) — bahasa Indonesia, boleh diindeks. */
export default async function LandingRootLayout({ children }: { children: React.ReactNode }) {
  const messages = await getMessages();
  return (
    <html lang="id" className={fontVariables} data-scroll-behavior="smooth">
      <body className="min-h-dvh bg-white">
        <NextIntlClientProvider locale="id" messages={{ landing: messages.landing }}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
