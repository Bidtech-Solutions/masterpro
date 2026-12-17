import type { Metadata } from "next";
import { Inter, Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";

import "@/styles/globals.css";

/** Font brand (DESIGN.md §3, §0). Variabel CSS dipakai token @theme di globals.css. */
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["italic"],
  variable: "--font-playfair",
  display: "swap",
});

const fontVariables = `${inter.variable} ${jakarta.variable} ${playfair.variable}`;

export const metadata: Metadata = {
  title: { default: "Dashboard MasterPro", template: "%s | Dashboard MasterPro" },
  robots: { index: false, follow: false },
  icons: {
    icon: { url: "/icon.png", sizes: "512x512", type: "image/png" },
    apple: { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const messages = await getMessages();

  return (
    <html lang="id" className={fontVariables} data-scroll-behavior="smooth">
      <body className="min-h-dvh">
        <NextIntlClientProvider locale="id" messages={{ dashboard: messages.dashboard }}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
