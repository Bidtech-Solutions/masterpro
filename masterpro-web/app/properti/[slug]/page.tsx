import {
  LuArrowRight,
  LuBath,
  LuBedDouble,
  LuLandPlot,
  LuLayers,
  LuMapPin,
  LuRuler,
  LuZap,
} from "react-icons/lu";
import { JsonLd } from "@/components/json-ld";
import { paths, serviceCity } from "@/lib/config";
import { getPublicProperty, getSimilarProperties } from "@/lib/api-server";
import Link from "next/link";
import { absoluteUrl, buildMetadata, realEstateListingJsonLd } from "@/lib/seo";
import { propertyShareDescription } from "@/lib/utils";
import messages from "@/i18n/id";
import { type PropertyCard as PropertyCardData, type PropertyDetail } from "@/types/property";

import { type Metadata } from "next";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { notFound } from "next/navigation";
import { PropertyCard } from "@/components/property-card";

import {
  BackButton,
  KprCalculatorCard,
  PhotoGallery,
  PropertyDescription,
  PropertyDetailSidebar,
} from "./page-client";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/properti/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPublicProperty(slug);
  if (!p || p.location.city.slug !== serviceCity.slug) return {};
  return buildMetadata({
    path: paths.property(slug),
    title: p.title,
    // Ringkasan lengkap agar pratinjau tautan WhatsApp informatif (WEB-D-09).
    description: propertyShareDescription(p),
    image: p.cover_image?.url,
  });
}

/** Detail properti (PRD §5.4, WEB-D-01..13). */
export default async function PropertyDetailPage({ params }: PageProps<"/properti/[slug]">) {
  const { slug } = await params;
  const [p, similar] = await Promise.all([getPublicProperty(slug), getSimilarProperties(slug, 3)]);
  // Cakupan wilayah khusus Kota Batam (PRD §4.1).
  if (!p || p.location.city.slug !== serviceCity.slug) notFound();
  const shareUrl = absoluteUrl(paths.property(slug));
  return (
    <>
      <div className="container-page py-6 md:py-10">
        <BackButton fallbackHref={paths.properties} className="mb-4 md:mb-6" />

        {/* Galeri Bento Foto Sesuai Gambar Referensi */}
        <PhotoGallery images={p.images} title={p.title} />

        {/* Dua Kolom Utama (Konten Kiri & Sticky Sidebar Kanan) */}
        <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Kolom Kiri: Spesifikasi, Deskripsi, Lokasi, Simulasi KPR */}
          <div className="min-w-0 space-y-6 md:space-y-8 lg:col-span-8">
            <PropertySpecs property={p} />
            <PropertyDescription
              description={p.description}
              facilities={p.facilities}
              customFacilities={p.custom_facilities}
            />
            {p.developer && <DeveloperInfoCard developer={p.developer} />}
            <PropertyLocation
              address={p.address}
              district={p.location.district}
              cityName={p.location.city.name}
              provinceName={p.location.province.name}
            />
            {p.listing_type === "sale" && <KprCalculatorCard initialPrice={p.price} />}
          </div>

          {/* Kolom Kanan: Sticky Sidebar (Harga, Profil Agen & Tombol WhatsApp) */}
          <div className="lg:col-span-4">
            <PropertyDetailSidebar property={p} shareUrl={shareUrl} />
          </div>
        </div>

        {/* Properti Serupa */}
        <SimilarProperties properties={similar} cityName={p.location.city.name} />

        {/* Banner Eksplorasi Properti Populer */}
        <PopularBanner />
      </div>

      {/* JSON-LD Schema RealEstateListing */}
      <JsonLd data={realEstateListingJsonLd(p)} />
    </>
  );
}

function PopularBanner() {
  const t = useTranslations("propertyDetail");
  return (
    <section className="relative my-16 overflow-hidden rounded-3xl bg-[#0B6BEA] p-8 text-white shadow-xl md:my-20 md:p-12">
      {/* Foto Rumah Mewah Latar Belakang (Terlihat jelas di sisi kanan) */}
      <div className="pointer-events-none absolute inset-y-0 right-0 w-full sm:w-3/4 md:w-3/5 lg:w-1/2">
        <Image
          src="/images/hero.jpg"
          alt="Properti Populer"
          fill
          priority
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover object-[65%_center]"
        />
        {/* Gradien biru halus di sisi kiri agar menyatu dengan background biru #0B6BEA tanpa menggelapkan rumah di kanan */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B6BEA] from-5% via-[#0B6BEA]/60 via-30% to-transparent" />
      </div>

      <div className="relative z-10 max-w-xl md:max-w-2xl">
        <h2 className="font-display text-2xl leading-tight font-extrabold tracking-tight text-white drop-shadow-xs md:text-3xl lg:text-4xl">
          {t("popularBannerTitle")}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-blue-50 drop-shadow-xs md:text-base">
          {t("popularBannerDesc")}
        </p>
        <div className="mt-6">
          <Link
            href={{ pathname: paths.properties, query: { sort: "popular" } }}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-blue-700 shadow-md shadow-black/10 transition-all hover:bg-blue-50 active:scale-98"
          >
            <span>{t("popularBannerCta")}</span>
            <LuArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}

interface PropertyLocationProps {
  address: string | null;
  district: string | null;
  cityName: string;
  provinceName: string;
}

/** Kartu lokasi di detail properti: alamat lengkap saja, tanpa peta (PRD WEB-D-08). */
const developerFieldKeys = [
  "developer_name",
  "project_name",
  "product_name",
  "unit_type",
  "unit_variant",
  "leasehold_until",
  "carport_text",
  "booking_fee_text",
  "down_payment_text",
  "promo_text",
  "promo_period",
  "installment_estimate",
  "payment_scheme",
  "handover_estimate",
  "units_available",
  "building_spec",
  "agent_commission_note",
] as const;

/** Informasi proyek primary developer; hanya field yang diizinkan publik tampil (PRD §7.11). */
function DeveloperInfoCard({ developer }: { developer: NonNullable<PropertyDetail["developer"]> }) {
  const t = useTranslations("propertyDetail");
  const rows = [
    ...developerFieldKeys.flatMap((key) => {
      const value = developer[key];
      return value ? [{ key, value }] : [];
    }),
    ...(developer.kpr_banks.length > 0
      ? [{ key: "kpr_banks" as const, value: developer.kpr_banks.join(", ") }]
      : []),
    ...(developer.cluster_facilities.length > 0
      ? [{ key: "cluster_facilities" as const, value: developer.cluster_facilities.join(", ") }]
      : []),
  ];
  if (rows.length === 0) return null;
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <h2 className="font-display text-h3 font-bold text-navy-900">{t("developerTitle")}</h2>
      <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {rows.map(({ key, value }) => (
          <div key={key}>
            <dt className="text-xs font-semibold text-slate-500">{t(`developerFields.${key}`)}</dt>
            <dd className="mt-0.5 text-sm font-medium text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function PropertyLocation({ address, district, cityName, provinceName }: PropertyLocationProps) {
  const t = useTranslations("propertyDetail");
  const place = [district, cityName, provinceName].filter(Boolean).join(", ");
  return (
    <section
      aria-labelledby="property-location-title"
      className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm md:p-8"
    >
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
          <LuMapPin className="size-5" aria-hidden />
        </div>
        <div className="min-w-0">
          <h2 id="property-location-title" className="font-display text-xl font-bold text-navy-900">
            {t("addressTitle")}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{address ? `${address}, ${place}` : place}</p>
        </div>
      </div>
    </section>
  );
}

interface PropertySpecsProps {
  property: PropertyDetail;
}

/** Memastikan kode enum dari API punya label di `i18n/id.ts`. */
function isKeyOf<T extends object>(key: string, labels: T): key is Extract<keyof T, string> {
  return Object.hasOwn(labels, key);
}

function PropertySpecs({ property: p }: PropertySpecsProps) {
  const t = useTranslations("propertyDetail");
  const place = [p.location.district, p.location.city.name, p.location.province.name]
    .filter(Boolean)
    .join(", ");
  const typeName = p.property_type.name_id;
  const isLand = p.property_type.slug === "tanah";
  // Soho mengikuti aturan field apartemen (PRD §7.1, §7.4).
  const isUnit = p.property_type.slug === "apartemen" || p.property_type.slug === "soho";
  const isKos = p.property_type.slug === "kos";
  // Data lama: form dashboard dulu menyimpan lantai unit apartemen di `floors` dan jumlah kamar kos di `bedrooms`.
  const floorLevel = isUnit ? (p.floor_level ?? p.floors) : null;
  const totalRooms = isKos ? (p.total_rooms ?? p.bedrooms) : null;
  // Nilai aktual dari database; null = tidak diisi/privat sehingga barisnya disembunyikan.
  const landAreaVal = p.land_area != null && p.land_area > 0 ? t("landArea", { area: p.land_area }) : null;
  const buildingAreaVal =
    !isLand && p.building_area != null && p.building_area > 0
      ? t("buildingArea", { area: p.building_area })
      : null;
  const floorsVal =
    !isLand && !isUnit && p.floors != null && p.floors > 0 ? t("floors", { n: p.floors }) : null;
  const floorLevelVal = floorLevel != null && floorLevel > 0 ? t("floorLevel", { n: floorLevel }) : null;
  const totalRoomsVal = totalRooms != null && totalRooms > 0 ? t("totalRooms", { n: totalRooms }) : null;
  const electricityVal =
    !isLand && p.electricity_va != null && p.electricity_va > 0
      ? t("electricity", { va: p.electricity_va.toLocaleString("id-ID") })
      : null;
  const certificateVal = p.certificate ? p.certificate.toUpperCase() : null;
  // Kode enum API → label Indonesia; nilai tak dikenal ditampilkan apa adanya.
  const furnishingVal =
    !isLand && p.furnishing
      ? isKeyOf(p.furnishing, messages.propertyDetail.furnishingValue)
        ? t(`furnishingValue.${p.furnishing}`)
        : p.furnishing
      : null;
  const facingVal = p.facing
    ? isKeyOf(p.facing, messages.propertyDetail.facingValue)
      ? t(`facingValue.${p.facing}`)
      : p.facing
    : null;
  const parkingVal = !isLand && p.carports != null && p.carports > 0 ? t("cars", { n: p.carports }) : null;
  const garageVal = !isLand && p.garages != null && p.garages > 0 ? t("cars", { n: p.garages }) : null;
  const waterVal = !isLand && p.water_source ? p.water_source : null;
  const yearVal = !isLand && p.year_built != null && p.year_built > 0 ? String(p.year_built) : null;
  const maidVal =
    !isLand && p.maid_bedrooms != null && p.maid_bedrooms > 0 ? t("maidBedrooms", { n: p.maid_bedrooms }) : null;
  const specRows = [
    { key: "type", label: t("specPropertyType"), value: typeName },
    { key: "certificate", label: t("specCertificate"), value: certificateVal },
    { key: "landArea", label: t("landAreaLabel"), value: landAreaVal },
    { key: "buildingArea", label: t("buildingAreaLabel"), value: buildingAreaVal },
    { key: "facing", label: t("specFacing"), value: facingVal },
    { key: "furnishing", label: t("specFurnishing"), value: furnishingVal },
    { key: "electricity", label: t("electricityLabel"), value: electricityVal },
    { key: "water", label: t("specWater"), value: waterVal },
    { key: "carport", label: t("specCarport"), value: parkingVal },
    { key: "garage", label: t("specGarage"), value: garageVal },
    { key: "floors", label: t("floorsLabel"), value: floorsVal },
    { key: "floorLevel", label: t("floorLevelLabel"), value: floorLevelVal },
    { key: "totalRooms", label: t("totalRoomsLabel"), value: totalRoomsVal },
    { key: "maidBedrooms", label: t("specMaidBedrooms"), value: maidVal },
    { key: "yearBuilt", label: t("specYear"), value: yearVal },
  ].filter((row): row is { key: string; label: string; value: string } => row.value !== null);
  const quickBadges = [
    totalRoomsVal
      ? { key: "totalRooms", icon: LuBedDouble, value: totalRoomsVal, label: t("totalRoomsLabel") }
      : null,
    !isLand && !isKos && p.bedrooms != null && p.bedrooms > 0
      ? {
          key: "bedrooms",
          icon: LuBedDouble,
          value: t("bedrooms", { n: p.bedrooms }),
          label: t("bedroomsLabel"),
        }
      : null,
    !isLand && p.bathrooms != null && p.bathrooms > 0
      ? {
          key: "bathrooms",
          icon: LuBath,
          value: t("bathrooms", { n: p.bathrooms }),
          label: t("bathroomsLabel"),
        }
      : null,
    p.land_area != null && p.land_area > 0
      ? {
          key: "landArea",
          icon: LuLandPlot,
          value: t("landArea", { area: p.land_area }),
          label: t("landAreaLabel"),
        }
      : null,
    !isLand && p.building_area != null && p.building_area > 0
      ? {
          key: "buildingArea",
          icon: LuRuler,
          value: t("buildingArea", { area: p.building_area }),
          label: t("buildingAreaLabel"),
        }
      : null,
    floorsVal ? { key: "floors", icon: LuLayers, value: floorsVal, label: t("floorsLabel") } : null,
    floorLevelVal
      ? { key: "floorLevel", icon: LuLayers, value: floorLevelVal, label: t("floorLevelLabel") }
      : null,
    !isLand && p.electricity_va != null && p.electricity_va > 0
      ? {
          key: "electricity",
          icon: LuZap,
          value: t("electricity", { va: p.electricity_va.toLocaleString("id-ID") }),
          label: t("electricityLabel"),
        }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null);
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm md:p-8">
      {/* Judul properti */}
      <div className="mb-4">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
            {typeName}
          </span>
        </div>
        <h1 className="font-display text-2xl leading-snug font-bold tracking-tight text-navy-900 md:text-3xl">
          {p.title}
        </h1>
        <div className="mt-2.5 flex items-center gap-1.5 text-sm text-slate-500">
          <LuMapPin className="size-4 shrink-0 text-blue-600" aria-hidden />
          <span>{place}</span>
        </div>
      </div>

      {/* Quick Highlight Badges (hanya menampilkan nilai yang tersedia & relevan) */}
      {quickBadges.length > 0 && (
        <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-6 md:gap-3">
          {quickBadges.map(({ key, icon: Icon, value, label }) => (
            <div
              key={key}
              className="flex flex-col items-center justify-center rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-center transition-colors hover:border-blue-100 hover:bg-blue-50/50"
            >
              <Icon className="mb-1.5 size-5 text-blue-600" />
              <span className="text-sm font-bold text-slate-800">{value}</span>
              <span className="text-[11px] text-slate-500">{label}</span>
            </div>
          ))}
        </div>
      )}

      {/* Tabel spesifikasi 2 kolom: hanya field yang terisi (PRD WEB-D-04) */}
      {specRows.length > 0 && (
        <div className="mt-8 border-t border-slate-100 pt-6">
          <h2 className="mb-4 text-base font-bold text-navy-900">{t("overviewAndSpecs")}</h2>
          <dl className="grid grid-cols-1 gap-x-8 gap-y-3.5 text-sm md:grid-cols-2">
            {specRows.map(({ key, label, value }) => (
              <div key={key} className="flex items-center justify-between gap-4 border-b border-slate-100 pb-2.5">
                <dt className="text-slate-500">{label}</dt>
                <dd className="text-right font-semibold text-slate-800">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}

interface SimilarPropertiesProps {
  properties: PropertyCardData[];
  cityName: string;
}

function SimilarProperties({ properties, cityName }: SimilarPropertiesProps) {
  const t = useTranslations("propertyDetail");
  if (!properties || properties.length === 0) return null;
  return (
    <section className="mt-16 md:mt-20">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-navy-900 md:text-3xl">
            {t("similarTitle", { city: cityName })}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">{t("similarSubtitle")}</p>
        </div>
        <Link
          href={paths.properties}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-600 transition-colors hover:text-blue-700"
        >
          <span>{t("similarSeeAll")}</span>
          <LuArrowRight className="size-4" aria-hidden />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8 lg:grid-cols-3">
        {properties.slice(0, 3).map((prop) => (
          <PropertyCard key={prop.id} property={prop} />
        ))}
      </div>
    </section>
  );
}
