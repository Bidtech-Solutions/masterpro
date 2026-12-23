import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  output: "standalone",
  async redirects() {
    return [
      { source: "/agents/:id/profile", destination: "/agents/:id", permanent: true },
      // Pembayaran & Laporan admin dipindah ke tab detail agen; total perusahaan ada di Ringkasan.
      { source: "/payouts", destination: "/agents", permanent: false },
      { source: "/reports", destination: "/home", permanent: false },
    ];
  },
  poweredByHeader: false,
  reactStrictMode: true,
  images: {
    formats: ["image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [96, 128, 256, 384],
    qualities: [60, 75, 85],
    minimumCacheTTL: 2678400, // 31 hari; object key media immutable
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },
};

export default withNextIntl(nextConfig);
