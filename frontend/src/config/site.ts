/** Identitas & kontak resmi perusahaan (PRD WEB-G-03). */
export const site = {
  name: "MasterPro Real Estate",
  /** Nama badan hukum. */
  legalName: "PT Persada Properti Indonesia",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost",
  mediaUrl: process.env.NEXT_PUBLIC_MEDIA_URL ?? "http://media.localhost",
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
      "https://maps.google.com/?q=Kompleks+Ruko+KBC+Tunas+Batam+Centre+A5+No.+3,+Belian,+Batam+Kota,+Batam",
    phone: "+62 812-6602-2918",
    phoneHref: "tel:+6281266022918",
    /** Nomor WhatsApp admin, format 62… tanpa "+" (PRD §7.6). Sama dengan nomor telepon usaha. */
    whatsappAdmin: "6281266022918",
    whatsappDisplay: "+62 812-6602-2918",
    /** Email utama (Customer Support). */
    email: "cs@masterpro.co.id",
    careerEmail: "career@masterpro.co.id",
  },
  social: [
    { name: "Instagram", href: "https://www.instagram.com/masterpro.realestate/" },
    { name: "Facebook", href: "https://www.facebook.com/profile.php?id=100090867102770" },
    { name: "TikTok", href: "https://www.tiktok.com/@masterpro.realestate" },
  ],
} as const;
