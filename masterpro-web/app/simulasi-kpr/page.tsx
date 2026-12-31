import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { LuArrowRight, LuHouse, LuInfo, LuMapPin } from "react-icons/lu";

import { listPublicProperties } from "@/lib/api-server";
import { kprDefaults, paths, propertiesUrl, serviceCity } from "@/lib/config";
import { buildMetadata } from "@/lib/seo";
import { calculateKpr, cn, formatArea, formatPriceFull, formatPriceShort, type KprInput } from "@/lib/utils";
import type { PropertyCard } from "@/types/property";

import { KprCalculator } from "./page-client";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("seo");
  return buildMetadata({ path: paths.kpr, title: t("kprTitle"), description: t("kprDescription") });
}

type SearchParams = Record<string, string | string[] | undefined>;

/** Isian dari URL `?harga=&dp=&tenor=&bunga=`; dihitung hanya bila keempatnya ada (PRD WEB-K-02). */
function readQuery(sp: SearchParams): { input: KprInput; calculated: boolean } {
  const { ranges } = kprDefaults;
  const read = (key: string) => {
    const raw = [sp[key]].flat()[0];
    const n = raw ? Number(raw) : NaN;
    return Number.isFinite(n) ? n : null;
  };
  const within = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
  const price = read("harga");
  const dp = read("dp");
  const tenor = read("tenor");
  const interest = read("bunga");
  return {
    input: {
      price: price === null ? kprDefaults.pagePrice : Math.round(within(price, kprDefaults.minPrice, kprDefaults.maxPrice)),
      downPaymentPercent:
        dp === null
          ? kprDefaults.downPaymentPercent
          : Math.round(within(dp, ranges.downPaymentPercent.min, ranges.downPaymentPercent.max)),
      tenorYears: kprDefaults.tenorOptions.find((y) => y === tenor) ?? kprDefaults.tenorYears,
      annualInterestPercent:
        interest === null
          ? kprDefaults.annualInterestPercent
          : Math.round(within(interest, ranges.annualInterestPercent.min, ranges.annualInterestPercent.max) * 100) / 100,
    },
    calculated: [price, dp, tenor, interest].every((v) => v !== null),
  };
}

/** Halaman Simulasi KPR (PRD §5.5.2 WEB-K-01..04, rumus §7.7). */
export default async function KprPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { input, calculated } = readQuery(await searchParams);
  const t = await getTranslations("kpr");
  // Saran listing hanya pelengkap: bila API gagal, hasil hitungan tetap tampil.
  const listings = calculated
    ? ((
        await listPublicProperties({
          listing_type: "sale",
          city: serviceCity.slug,
          max_price: input.price,
          sort: "price_desc",
          per_page: kprDefaults.suggestedListings,
        }).catch(() => null)
      )?.data ?? [])
    : [];

  return (
    <>
      <section className="bg-slate-50 pt-9 pb-12 md:pt-16 md:pb-20">
        <div className="container-page">
          <h1 className="font-display text-[2rem] leading-tight font-extrabold tracking-tight text-navy-900 md:text-[2.5rem]">
            {t("title")} <em className="font-accent font-normal text-blue-600">{t("titleAccent")}</em>
          </h1>
          <p className="mt-3 max-w-2xl leading-relaxed text-slate-600">{t("subtitle")}</p>
          <KprCalculator input={input} calculated={calculated} />
          <p className="mt-5 flex items-start gap-2 text-sm text-slate-500">
            <LuInfo className="mt-0.5 size-4 shrink-0" aria-hidden />
            {t("disclaimer")}
          </p>
        </div>
      </section>
      {calculated ? <TenorTable input={input} /> : null}
      {listings.length > 0 ? <SuggestedProperties input={input} listings={listings} /> : null}
      <Tips />
    </>
  );
}

const sectionTitle = "font-display text-[1.625rem] leading-tight font-extrabold tracking-tight text-balance text-navy-900 md:text-3xl";

/** Tabel banding cicilan untuk semua pilihan jangka waktu (WEB-K-03). */
function TenorTable({ input }: { input: KprInput }) {
  const t = useTranslations("kpr");
  // Judul kolom boleh turun baris di layar sempit agar semua kolom muat tanpa digeser
  const head = "px-1.5 py-4 text-right font-semibold min-[340px]:px-2 min-[390px]:px-3 sm:px-6 lg:px-3 xl:px-6 xl:whitespace-nowrap";
  const cell = "px-1.5 py-4 text-right whitespace-nowrap min-[340px]:px-2 min-[390px]:px-3 sm:px-6 lg:px-3 xl:px-6";
  return (
    <section className="container-page grid items-start gap-6 py-12 md:py-20 lg:grid-cols-[22.5rem_minmax(0,1fr)] lg:gap-16">
      <div>
        <h2 className={sectionTitle}>{t("compareTitle")}</h2>
        <p className="mt-2.5 leading-relaxed text-slate-600">{t("compareHint")}</p>
      </div>
      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full text-[0.8125rem] text-slate-700 min-[390px]:text-sm sm:text-[0.9375rem]">
          <thead className="bg-slate-50 text-xs text-slate-600 sm:text-[0.8125rem]">
            <tr>
              <th scope="col" className={cn(head, "text-left")}>
                {t("compareTenor")}
              </th>
              <th scope="col" className={head}>
                {t("compareMonthly")}
              </th>
              <th scope="col" className={head}>
                {t("totalInterest")}
              </th>
              <th scope="col" className={cn(head, "hidden md:table-cell")}>
                {t("compareIncome")}
              </th>
            </tr>
          </thead>
          <tbody>
            {kprDefaults.tenorOptions.map((years) => {
              const r = calculateKpr({ ...input, tenorYears: years });
              const active = years === input.tenorYears;
              const strong = cn("font-bold", active ? "text-blue-700" : "text-navy-900");
              return (
                <tr key={years} className={cn("border-t border-slate-200", active && "bg-blue-50")}>
                  <th scope="row" className={cn(cell, "text-left", strong)}>
                    {t("years", { years })}
                  </th>
                  <td className={cn(cell, strong)}>{formatPriceFull(r.monthlyInstallment)}</td>
                  <td className={cell}>{formatPriceShort(r.totalPayment - r.loanAmount)}</td>
                  <td className={cn(cell, "hidden md:table-cell")}>{formatPriceShort(r.minimumIncome)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Listing jual dalam batas harga beserta cicilannya (WEB-K-03). */
function SuggestedProperties({ input, listings }: { input: KprInput; listings: PropertyCard[] }) {
  const t = useTranslations("kpr");
  const common = useTranslations("common");
  return (
    <section className="bg-blue-50 py-12 md:py-20">
      <div className="container-page">
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h2 className={sectionTitle}>{t("propertiesTitle", { price: formatPriceShort(input.price) })}</h2>
            <p className="mt-2.5 leading-relaxed text-slate-600">{t("propertiesHint")}</p>
          </div>
          <Link
            href={propertiesUrl({ listing: "sale", max_price: String(input.price), sort: "price_desc" })}
            className="inline-flex shrink-0 items-center gap-2 text-[0.9375rem] font-bold text-blue-700 hover:underline"
          >
            {common("seeAll")}
            <LuArrowRight className="size-4.5" aria-hidden />
          </Link>
        </div>
        <div className="mt-6 grid gap-4 md:mt-8 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
          {listings.map((p) => {
            const specs = [
              p.bedrooms != null && `${p.bedrooms} ${common("spec.bedrooms")}`,
              p.bathrooms != null && `${p.bathrooms} ${common("spec.bathrooms")}`,
              p.building_area != null && `${common("spec.buildingArea")} ${formatArea(p.building_area)}`,
              p.building_area == null && p.land_area != null && `${common("spec.landArea")} ${formatArea(p.land_area)}`,
            ].filter(Boolean);
            return (
              <Link
                key={p.id}
                href={paths.property(p.slug)}
                className="group flex flex-col overflow-hidden rounded-lg bg-white shadow-card transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="relative h-50 w-full overflow-hidden bg-slate-100 md:h-58">
                  {p.cover_image ? (
                    <Image
                      unoptimized
                      src={p.cover_image.url}
                      alt={common("photoAlt", { title: p.title, n: 1 })}
                      fill
                      sizes="(min-width: 1024px) 400px, (min-width: 768px) 50vw, 100vw"
                      className="object-cover"
                    />
                  ) : (
                    <LuHouse className="absolute inset-0 m-auto size-12 text-slate-300" aria-hidden />
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="font-display text-[1.375rem] font-extrabold tracking-tight text-navy-900">
                    {formatPriceShort(p.price)}
                  </p>
                  <h3 className="mt-1.5 line-clamp-2 font-display font-bold text-navy-900 group-hover:text-blue-700">
                    {p.title}
                  </h3>
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-500">
                    <LuMapPin className="size-4 shrink-0" aria-hidden />
                    <span className="truncate">
                      {[p.location.district, p.location.city.name].filter(Boolean).join(", ")}
                    </span>
                  </p>
                  {specs.length > 0 ? <p className="mt-2 mb-4 text-sm text-slate-700">{specs.join(" · ")}</p> : null}
                  <p className="mt-auto flex items-baseline justify-between gap-2 border-t border-slate-200 pt-3.5 text-sm text-slate-600">
                    {t("compareMonthly")}
                    <strong className="text-base whitespace-nowrap text-blue-700">
                      {formatPriceFull(calculateKpr({ ...input, price: p.price }).monthlyInstallment)}
                    </strong>
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** Hal yang perlu diketahui sebelum mengajukan KPR (WEB-K-04). */
function Tips() {
  const t = useTranslations("kpr");
  const tips = [
    { title: t("tips.rateTitle"), body: t("tips.rate") },
    { title: t("tips.costTitle"), body: t("tips.cost") },
    { title: t("tips.incomeTitle"), body: t("tips.income") },
  ];
  return (
    <section className="container-page grid gap-6 pt-12 pb-4 md:pt-20 lg:grid-cols-[22.5rem_minmax(0,1fr)] lg:gap-16">
      <h2 className={sectionTitle}>{t("tipsTitle")}</h2>
      <div className="divide-y divide-slate-200">
        {tips.map((tip) => (
          <div key={tip.title} className="py-6 first:pt-0">
            <h3 className="font-display text-lg font-bold text-navy-900">{tip.title}</h3>
            <p className="mt-2 max-w-2xl leading-relaxed text-slate-600">{tip.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
