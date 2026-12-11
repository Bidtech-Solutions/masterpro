/**
 * Identitas & kontak perusahaan (PRD WEB-G-03).
 * [KONFIRMASI KLIEN] Semua nilai kontak di bawah masih contoh dari desain Stitch — ganti dengan data resmi.
 */
export const site = {
  name: "MasterPro Real Estate",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost",
  mediaUrl: process.env.NEXT_PUBLIC_MEDIA_URL ?? "http://media.localhost",
  /** Alamat aplikasi dashboard & landing agen (subdomain agen, PRD §10.1). */
  dashboardUrl: (process.env.NEXT_PUBLIC_DASHBOARD_URL ?? "http://agen.localhost").replace(/\/$/, ""),
  /** ID pengukuran Google Analytics 4 (G-…); kosong = analytics nonaktif. */
  gaId: process.env.NEXT_PUBLIC_GA_ID ?? "",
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

/** Tujuan tombol "Masuk" di website (halaman login dashboard). */
export const dashboardLoginUrl = `${site.dashboardUrl}/dashboard/login`;
