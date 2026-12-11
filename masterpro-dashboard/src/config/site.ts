/**
 * Identitas & kontak perusahaan (PRD WEB-G-03).
 * [KONFIRMASI KLIEN] Semua nilai kontak di bawah masih contoh dari desain Stitch — ganti dengan data resmi.
 */
export const site = {
  name: "MasterPro Real Estate",
  /** Alamat aplikasi ini (landing agen + dashboard, subdomain agen; PRD §10.1). */
  url: (process.env.NEXT_PUBLIC_DASHBOARD_URL ?? "http://agen.localhost").replace(/\/$/, ""),
  /** Alamat website publik (katalog). */
  webUrl: (process.env.NEXT_PUBLIC_WEB_URL ?? "http://localhost").replace(/\/$/, ""),
  mediaUrl: process.env.NEXT_PUBLIC_MEDIA_URL ?? "http://media.localhost",
  /** Bahasa bawaan website publik; dipakai membentuk tautan katalog (localePrefix "always"). */
  webLocale: "id",
  logo: "/images/masterpro/Maspro-03.png",
  logoWhite: "/images/masterpro/Maspro-08.png",
  logoHorizontal: "/images/masterpro/Maspro-02.png",
  logoVertical: "/images/masterpro/Maspro-03.png",
  logoVerticalWhite: "/images/masterpro/Maspro-07.png",
  ogImage: "/brand/og-default.jpg",
  contact: {
    address:
      "Kompleks Ruko KBC Tunas Batam Centre A5 No. 3, Kel. Belian, Kec. Batam Kota, Kota Batam, Kepulauan Riau",
    mapsUrl:
      "https://maps.google.com/?q=Kompleks+Ruko+KBC+Tunas+Batam+Centre+A5+No.+3%2C+Kel.+Belian%2C+Kec.+Batam+Kota%2C+Kota+Batam%2C+Kepulauan+Riau",
    phone: "+62 812-6602-2918",
    phoneHref: "tel:+6281266022918",
    /** Nomor WhatsApp admin, format 62… tanpa "+" (PRD §7.6). */
    whatsappAdmin: "628117788990",
    whatsappDisplay: "+62 811-7788-990",
    email: "info@masterprorealestate.co.id",
  },
  social: [
    { name: "Instagram", href: "https://instagram.com/" },
    { name: "Facebook", href: "https://facebook.com/" },
    { name: "LinkedIn", href: "https://linkedin.com/" },
    { name: "YouTube", href: "https://youtube.com/" },
  ],
} as const;
