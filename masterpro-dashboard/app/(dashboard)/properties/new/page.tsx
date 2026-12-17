"use client";

import { FaHouse, FaStar } from "react-icons/fa6";
import {
  LuArrowLeft,
  LuBuilding,
  LuBuilding2,
  LuCircleCheck,
  LuImage,
  LuInfo,
  LuLink2,
  LuLoaderCircle,
  LuLocateFixed,
  LuMapPin,
  LuMountain,
  LuNavigation,
  LuPlus,
  LuSave,
  LuStore,
  LuTag,
  LuTrash2,
  LuCloudUpload,
  LuCircleX,
} from "react-icons/lu";

import { defaultDistrict, mapConfig, serviceCity, serviceProvince } from "@/lib/config";
import { useAuth } from "@/lib/auth";
import { apiRequest } from "@/lib/api";
import { cn, parseCoordinates, roundCoordinate } from "@/lib/utils";
import { type AgentOption } from "@/types/agent";
import { type ListingType, type MarketType, type RentPeriod } from "@/types/property";
import { type Map as LeafletMap, type Marker } from "leaflet";
import "leaflet/dist/leaflet.css";

import { useTranslations } from "next-intl";
import Image from "next/image";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

export default function NewPropertyPage() {
  const t = useTranslations("dashboard");
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [listingAgent, setListingAgent] = useState("");
  const [agentOptions, setAgentOptions] = useState<AgentOption[] | null>(null);
  const [agentsFailed, setAgentsFailed] = useState(false);
  const [ownerName, setOwnerName] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");
  useEffect(() => {
    if (!isAdmin) return;
    const controller = new AbortController();
    apiRequest<AgentOption[] | null>("/agents/options", { signal: controller.signal })
      .then((options) => {
        if (!controller.signal.aborted)
          setAgentOptions(options?.filter(({ status }) => status === "active") ?? []);
      })
      .catch(() => {
        if (!controller.signal.aborted) setAgentsFailed(true);
      });
    return () => controller.abort();
  }, [isAdmin]);
  // Card 1: Basic Info (Clean state, not pre-filled)
  const [listingType, setListingType] = useState<ListingType>("sale");
  const [marketType, setMarketType] = useState<MarketType>("secondary");
  const [propertyType, setPropertyType] = useState<PropertyTypeSlug>("rumah");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  // Card 2: Pricing (Clean state)
  const [price, setPrice] = useState<number>(0);
  const [rentPeriod, setRentPeriod] = useState<RentPeriod | null>(null);
  const [isNegotiable, setIsNegotiable] = useState(false);
  // Card 3: Location — wilayah terkunci Kota Batam (PRD §4.1)
  const [district, setDistrict] = useState<string>(defaultDistrict);
  const [postalCode, setPostalCode] = useState("");
  const [address, setAddress] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  // Card 4: Specs (Clean state)
  const [landArea, setLandArea] = useState<number | "">("");
  const [buildingArea, setBuildingArea] = useState<number | "">("");
  const [bedrooms, setBedrooms] = useState<number | "">("");
  const [bathrooms, setBathrooms] = useState<number | "">("");
  const [maidBedrooms, setMaidBedrooms] = useState<number | "">("");
  const [floors, setFloors] = useState("");
  const [carports, setCarports] = useState("");
  const [electricity, setElectricity] = useState("2200");
  const [waterSource, setWaterSource] = useState("PDAM / ATB Batam");
  const [certificate, setCertificate] = useState("shm");
  const [furnishing, setFurnishing] = useState("semi_furnished");
  const [facing, setFacing] = useState("north");
  const [yearBuilt, setYearBuilt] = useState("");
  // Card 5: Media (Clean state: empty photos list)
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  // State
  const [createdPropertyId, setCreatedPropertyId] = useState<string | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    isError?: boolean;
  } | null>(null);
  // Completion calculation matching checklist items
  const completionItems: CompletionItem[] = useMemo(() => {
    const isSpecsComplete =
      propertyType === "tanah"
        ? landArea !== "" && landArea > 0
        : propertyType === "apartemen"
          ? buildingArea !== "" &&
            buildingArea > 0 &&
            bedrooms !== "" &&
            bedrooms >= 0 &&
            bathrooms !== "" &&
            bathrooms >= 0
          : landArea !== "" &&
            landArea > 0 &&
            buildingArea !== "" &&
            buildingArea > 0 &&
            bedrooms !== "" &&
            bedrooms >= 0 &&
            bathrooms !== "" &&
            bathrooms >= 0;
    return [
      {
        id: "c-title-desc",
        label: t("checkTitleDesc"),
        isComplete: title.trim().length >= 10 && description.trim().length >= 50,
      },
      {
        id: "c-price-cert",
        label: t("checkPriceCert"),
        isComplete: price > 0 && certificate.trim() !== "",
      },
      {
        id: "c-location",
        label: t("checkLocation"),
        isComplete: address.trim().length > 0 && district.trim().length > 0,
      },
      {
        id: "c-specs",
        label: t("checkSpecs"),
        isComplete: isSpecsComplete,
      },
      {
        id: "c-cover-photo",
        label: t("checkCoverPhoto"),
        isComplete: photos.some((p) => p.isCover && !p.isUploading),
      },
      {
        id: "c-map-coords",
        label: t("checkMapCoords"),
        isComplete: latitude !== null && longitude !== null,
        isOptional: true,
      },
    ];
  }, [
    title,
    description,
    price,
    certificate,
    address,
    district,
    landArea,
    buildingArea,
    bedrooms,
    bathrooms,
    photos,
    latitude,
    longitude,
    propertyType,
    t,
  ]);
  const completionPercent = useMemo(() => {
    const completedCount = completionItems.filter((i) => i.isComplete).length;
    if (completedCount === 0) return 0;
    if (completedCount === 5) return 85;
    return Math.round((completedCount / completionItems.length) * 100);
  }, [completionItems]);
  const handleSave = async (targetStatus: "draft" | "active") => {
    if (targetStatus === "active") {
      setIsPublishing(true);
      if (title.trim().length < 10) {
        setToast({ message: t("errorTitleMin10"), isError: true });
        setIsPublishing(false);
        return;
      }
      if (description.trim().length < 50) {
        setToast({ message: t("errorDescriptionMin50"), isError: true });
        setIsPublishing(false);
        return;
      }
      if (price <= 0) {
        setToast({ message: "Harga properti wajib diisi dan lebih dari 0", isError: true });
        setIsPublishing(false);
        return;
      }
      if (!address.trim()) {
        setToast({ message: "Alamat lengkap wajib diisi untuk penayangan", isError: true });
        setIsPublishing(false);
        return;
      }
      if (propertyType !== "apartemen" && (landArea === "" || Number(landArea) <= 0)) {
        setToast({ message: "Luas tanah wajib diisi dan lebih dari 0 m²", isError: true });
        setIsPublishing(false);
        return;
      }
      if (propertyType !== "tanah" && (buildingArea === "" || Number(buildingArea) <= 0)) {
        setToast({ message: "Luas bangunan wajib diisi dan lebih dari 0 m²", isError: true });
        setIsPublishing(false);
        return;
      }
      if (photos.length === 0) {
        setToast({ message: "Minimal 1 foto wajib diunggah untuk menayangkan listing", isError: true });
        setIsPublishing(false);
        return;
      }
    } else {
      setIsSavingDraft(true);
      if (title.trim().length < 5) {
        setToast({ message: "Judul listing minimal 5 karakter untuk menyimpan draf", isError: true });
        setIsSavingDraft(false);
        return;
      }
      if (price <= 0) {
        setToast({ message: "Harga properti harus lebih besar dari 0", isError: true });
        setIsSavingDraft(false);
        return;
      }
    }
    setToast(null);
    const typeMap: Record<PropertyTypeSlug, number> = {
      rumah: 1,
      apartemen: 2,
      ruko: 3,
      kos: 4,
      tanah: 5,
    };
    const payload = {
      agent_id: isAdmin ? listingAgent || null : undefined,
      owner_name: ownerName.trim() || null,
      owner_phone: ownerPhone.trim() || null,
      listing_type: listingType,
      market_type: marketType,
      property_type_id: typeMap[propertyType] ?? 1,
      title: title.trim(),
      description: description.trim(),
      price: price,
      rent_period: listingType === "rent" ? (rentPeriod ?? "monthly") : null,
      is_price_negotiable: isNegotiable,
      province_id: serviceProvince.id,
      city_id: serviceCity.id,
      district: district.trim() || undefined,
      address: address.trim() || undefined,
      latitude: latitude ?? undefined,
      longitude: longitude ?? undefined,
      land_area: landArea !== "" && propertyType !== "apartemen" ? Number(landArea) : undefined,
      building_area: buildingArea !== "" && propertyType !== "tanah" ? Number(buildingArea) : undefined,
      bedrooms: bedrooms !== "" && propertyType !== "tanah" ? Number(bedrooms) : undefined,
      bathrooms: bathrooms !== "" && propertyType !== "tanah" ? Number(bathrooms) : undefined,
      maid_bedrooms: maidBedrooms !== "" && propertyType !== "tanah" ? Number(maidBedrooms) : undefined,
      floors: floors && propertyType !== "tanah" ? Number(floors.replace(/\D/g, "")) || undefined : undefined,
      carports:
        carports && propertyType !== "tanah" ? Number(carports.replace(/\D/g, "")) || undefined : undefined,
      electricity_va: electricity ? Number(electricity) : undefined,
      water_source: waterSource || undefined,
      certificate: certificate || undefined,
      furnishing: furnishing || undefined,
      facing: facing || undefined,
      year_built: yearBuilt ? Number(yearBuilt) : undefined,
    };
    try {
      let newId = createdPropertyId;
      if (!newId) {
        // 1. Create property (initial status draft)
        const res = await apiRequest<{
          id: string;
          slug: string;
        }>("/properties", {
          method: "POST",
          body: payload,
        });
        newId = res.id;
        setCreatedPropertyId(newId);
      } else {
        // Jika draf sudah dibuat pada percobaan sebelumnya, perbarui datanya tanpa membuat duplikat
        await apiRequest(`/properties/${newId}`, {
          method: "PATCH",
          body: payload,
        });
      }
      // 2. Upload actual binary photos if any
      const photosWithFiles = photos.filter((p) => p.rawFile);
      if (newId && photosWithFiles.length > 0) {
        const formData = new FormData();
        for (const p of photosWithFiles) {
          if (p.rawFile) {
            formData.append("files", p.rawFile);
          }
        }
        await apiRequest(`/properties/${newId}/images`, {
          method: "POST",
          body: formData,
        });
      }
      // 3. If target is active, activate status
      if (targetStatus === "active" && newId) {
        await apiRequest(`/properties/${newId}/status`, {
          method: "PATCH",
          body: { status: "active" },
        });
        setToast({ message: t("propertyPublishedSuccess") });
      } else {
        setToast({ message: t("propertyDraftSavedSuccess") });
      }
      setTimeout(() => {
        setIsPublishing(false);
        setIsSavingDraft(false);
        router.push("/properties");
      }, 1200);
    } catch (err: unknown) {
      setIsPublishing(false);
      setIsSavingDraft(false);
      const msg = err instanceof Error ? err.message : "Gagal menyimpan properti";
      setToast({ message: msg, isError: true });
    }
  };
  return (
    <div className="space-y-6">
      {/* Toast Feedback */}
      {toast && (
        <div
          className={`fixed right-6 bottom-6 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-xl transition-all ${toast.isError ? "border border-rose-700 bg-rose-900" : "bg-slate-900"}`}
        >
          {toast.isError ? (
            <LuCircleX className="size-5 text-rose-400" aria-hidden />
          ) : (
            <LuCircleCheck className="size-5 text-emerald-400" aria-hidden />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900 sm:text-2xl">
            {t("addPropertyTitle")}
          </h1>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">{t("addPropertySubtitle")}</p>
        </div>

        <NextLink
          href="/properties"
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 sm:self-auto"
        >
          <LuArrowLeft className="size-3.5" aria-hidden />
          <span>{t("backToProperties")}</span>
        </NextLink>
      </div>

      {/* 2-Column Grid (Main Cards Left, Sticky Completion Sidebar Right) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column (Main Form Cards) */}
        <div className="space-y-6 lg:col-span-8">
          {/* Card 1: Informasi Dasar & Tipe Properti */}
          <CardBasicInfo
            listingType={listingType}
            setListingType={setListingType}
            marketType={marketType}
            setMarketType={setMarketType}
            propertyType={propertyType}
            setPropertyType={setPropertyType}
            title={title}
            setTitle={setTitle}
            description={description}
            setDescription={setDescription}
          />

          <section
            aria-labelledby="owner-heading"
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
          >
            <div>
              <h2 id="owner-heading" className="font-display text-lg font-bold text-slate-900">
                {t("ownerContactTitle")}
              </h2>
              <p className="mt-1 text-sm text-slate-600">{t("ownerContactDashboard")}</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-slate-700">
                {t("ownerContactName")}
                <input
                  type="text"
                  maxLength={120}
                  value={ownerName}
                  onChange={(event) => setOwnerName(event.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900"
                />
              </label>
              <label className="block text-sm font-semibold text-slate-700">
                {t("ownerContactPhone")}
                <input
                  type="tel"
                  maxLength={20}
                  value={ownerPhone}
                  onChange={(event) => setOwnerPhone(event.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900"
                />
              </label>
            </div>
            {isAdmin && (
              <label className="block text-sm font-semibold text-slate-700">
                {t("listingAgentLabel")}
                <select
                  value={listingAgent}
                  onChange={(event) => setListingAgent(event.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900"
                >
                  <option value="">{t("companyListingAgent")}</option>
                  {agentOptions?.map((agent) => (
                    <option key={agent.id} value={agent.id}>
                      {agent.name}
                    </option>
                  ))}
                </select>
                {agentsFailed ? (
                  <span role="alert" className="mt-1 block text-xs text-rose-700">
                    {t("listingAgentLoadFailed")}
                  </span>
                ) : (
                  agentOptions === null && (
                    <span role="status" className="mt-1 block text-xs text-slate-600">
                      {t("listingAgentLoading")}
                    </span>
                  )
                )}
              </label>
            )}
          </section>

          {/* Card 2: Harga & Transaksi */}
          <CardPricing
            price={price}
            setPrice={setPrice}
            listingType={listingType}
            rentPeriod={rentPeriod}
            setRentPeriod={setRentPeriod}
            isNegotiable={isNegotiable}
            setIsNegotiable={setIsNegotiable}
          />

          {/* Card 3: Lokasi Properti */}
          <CardLocation
            district={district}
            setDistrict={setDistrict}
            postalCode={postalCode}
            setPostalCode={setPostalCode}
            address={address}
            setAddress={setAddress}
            latitude={latitude}
            longitude={longitude}
            setCoordinates={(lat, lng) => {
              setLatitude(lat);
              setLongitude(lng);
            }}
          />

          {/* Card 4: Spesifikasi Hunian / Bangunan */}
          <CardSpecs
            propertyType={propertyType}
            landArea={landArea}
            setLandArea={setLandArea}
            buildingArea={buildingArea}
            setBuildingArea={setBuildingArea}
            bedrooms={bedrooms}
            setBedrooms={setBedrooms}
            bathrooms={bathrooms}
            setBathrooms={setBathrooms}
            maidBedrooms={maidBedrooms}
            setMaidBedrooms={setMaidBedrooms}
            floors={floors}
            setFloors={setFloors}
            carports={carports}
            setCarports={setCarports}
            electricity={electricity}
            setElectricity={setElectricity}
            waterSource={waterSource}
            setWaterSource={setWaterSource}
            certificate={certificate}
            setCertificate={setCertificate}
            furnishing={furnishing}
            setFurnishing={setFurnishing}
            facing={facing}
            setFacing={setFacing}
            yearBuilt={yearBuilt}
            setYearBuilt={setYearBuilt}
          />

          {/* Card 5: Foto & Media */}
          <CardMedia photos={photos} setPhotos={setPhotos} />
        </div>

        {/* Right Column (Sticky Completion Sidebar) */}
        <div className="lg:col-span-4">
          <CardCompletionSidebar
            items={completionItems}
            percent={completionPercent}
            onPublish={() => handleSave("active")}
            onSaveDraft={() => handleSave("draft")}
            isPublishing={isPublishing}
            isSavingDraft={isSavingDraft}
          />
        </div>
      </div>
    </div>
  );
}

type PropertyTypeSlug = "rumah" | "apartemen" | "ruko" | "kos" | "tanah";

interface CardBasicInfoProps {
  listingType: ListingType;
  setListingType: (type: ListingType) => void;
  marketType: MarketType;
  setMarketType: (market: MarketType) => void;
  propertyType: PropertyTypeSlug;
  setPropertyType: (type: PropertyTypeSlug) => void;
  title: string;
  setTitle: (title: string) => void;
  description: string;
  setDescription: (desc: string) => void;
}

const propertyTypes = [
  { slug: "rumah", label: "Rumah", icon: FaHouse },
  { slug: "apartemen", label: "Apartemen", icon: LuBuilding },
  { slug: "ruko", label: "Ruko", icon: LuStore },
  { slug: "kos", label: "Gedung Kos", icon: LuBuilding2 },
  { slug: "tanah", label: "Tanah", icon: LuMountain },
] as const;

function CardBasicInfo({
  listingType,
  setListingType,
  marketType,
  setMarketType,
  propertyType,
  setPropertyType,
  title,
  setTitle,
  description,
  setDescription,
}: CardBasicInfoProps) {
  const t = useTranslations("dashboard");
  // Character count calculation (PRD §7.4 requires >= 50 characters)
  const charCount = description.length;
  const minChars = 50;
  const maxChars = 2000;
  const isMinMet = charCount >= minChars;
  const remainingChars = minChars - charCount;
  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
      {/* Header */}
      <div className="flex items-start gap-3.5 border-b border-slate-100 pb-5">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-blue-100 bg-[#EBF5FF] text-[#2563EB]">
          <LuInfo className="size-5" aria-hidden />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-900">{t("cardBasicInfoTitle")}</h2>
          <p className="mt-0.5 text-xs text-slate-500">{t("cardBasicInfoSubtitle")}</p>
        </div>
      </div>

      <div className="mt-6 space-y-6">
        {/* Row 1: Tipe Transaksi & Status Pasar */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {/* Tipe Transaksi */}
          <div>
            <label className="block text-xs font-bold text-slate-700">
              {t("transactionType")} <span className="text-red-500">*</span>
            </label>
            <div className="mt-2 grid grid-cols-2 gap-1 rounded-xl bg-[#F1F5F9] p-1">
              <button
                type="button"
                onClick={() => setListingType("sale")}
                className={`rounded-lg px-3 py-2.5 text-xs font-bold transition-all ${
                  listingType === "sale"
                    ? "border border-[#BFDBFE] bg-white text-[#2563EB] shadow-xs"
                    : "bg-transparent font-medium text-slate-600 hover:text-slate-900"
                }`}
              >
                {t("forSale")}
              </button>
              <button
                type="button"
                onClick={() => {
                  // Tanah & Kos don't allow rent in PRD §7.1
                  if (propertyType === "tanah" || propertyType === "kos") {
                    setPropertyType("rumah");
                  }
                  setListingType("rent");
                }}
                className={`rounded-lg px-3 py-2.5 text-xs font-bold transition-all ${
                  listingType === "rent"
                    ? "border border-[#BFDBFE] bg-white text-[#2563EB] shadow-xs"
                    : "bg-transparent font-medium text-slate-600 hover:text-slate-900"
                }`}
              >
                {t("forRent")}
              </button>
            </div>
          </div>

          {/* Status Pasar */}
          <div>
            <label className="block text-xs font-bold text-slate-700">
              {t("marketStatus")} <span className="text-red-500">*</span>
            </label>
            <div className="mt-2 grid grid-cols-2 gap-1 rounded-xl bg-[#F1F5F9] p-1">
              <button
                type="button"
                onClick={() => setMarketType("primary")}
                className={`rounded-lg px-3 py-2.5 text-xs font-bold transition-all ${
                  marketType === "primary"
                    ? "border border-[#BFDBFE] bg-white text-[#2563EB] shadow-xs"
                    : "bg-transparent font-medium text-slate-600 hover:text-slate-900"
                }`}
              >
                {t("marketPrimary")}
              </button>
              <button
                type="button"
                onClick={() => setMarketType("secondary")}
                className={`rounded-lg px-3 py-2.5 text-xs font-bold transition-all ${
                  marketType === "secondary"
                    ? "border border-[#BFDBFE] bg-white text-[#2563EB] shadow-xs"
                    : "bg-transparent font-medium text-slate-600 hover:text-slate-900"
                }`}
              >
                {t("marketSecondary")}
              </button>
            </div>
          </div>
        </div>

        {/* Row 2: Pilih Tipe Properti */}
        <div>
          <label className="block text-xs font-bold text-slate-700">
            {t("selectPropertyType")} <span className="text-red-500">*</span>
          </label>
          <div className="mt-2.5 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {propertyTypes.map((pt) => {
              const Icon = pt.icon;
              const isSelected = propertyType === pt.slug;
              // Kos and Tanah can only be sold (PRD §7.1)
              const isDisabled = listingType === "rent" && (pt.slug === "kos" || pt.slug === "tanah");
              return (
                <button
                  key={pt.slug}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => setPropertyType(pt.slug)}
                  className={`flex flex-col items-center justify-center rounded-2xl p-4 text-center transition-all ${
                    isDisabled
                      ? "cursor-not-allowed border border-slate-100 bg-slate-50 opacity-40"
                      : isSelected
                        ? "border-2 border-[#2563EB] bg-[#F8FAFC] font-bold text-[#2563EB] shadow-xs"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50/50"
                  }`}
                >
                  <Icon className={`mb-2 size-6 ${isSelected ? "text-[#2563EB]" : "text-slate-500"}`} />
                  <span className="text-xs">{pt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 3: Judul Listing Publik */}
        <div>
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold text-slate-700">
              {t("publicListingTitle")} <span className="text-red-500">*</span>
            </label>
            <span className="text-[11px] font-normal text-slate-400">
              {t("titleCharCount", { current: title.length, max: 160 })}
            </span>
          </div>
          <input
            type="text"
            required
            maxLength={160}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Rumah Minimalis Modern 2 Lantai Siap Huni Klaster Dutamas"
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] focus:outline-hidden sm:text-sm"
          />
          <p className="mt-1.5 text-[11px] leading-normal text-slate-400">{t("publicTitleHint")}</p>
        </div>

        {/* Row 4: Deskripsi Lengkap Properti */}
        <div>
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold text-slate-700">
              {t("fullDescription")} <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center gap-2">
              {charCount > 0 && !isMinMet && (
                <span className="text-[11px] font-medium text-amber-600">
                  {t("descMinRemaining", { count: remainingChars })}
                </span>
              )}
              {isMinMet && (
                <span className="text-[11px] font-medium text-emerald-600">{t("descMinMet")}</span>
              )}
              <span
                className={`text-[11px] ${
                  charCount === 0
                    ? "text-slate-400"
                    : isMinMet
                      ? "font-medium text-emerald-600"
                      : "font-medium text-amber-600"
                }`}
              >
                {t("descCharCountMin", { current: charCount, max: maxChars, min: minChars })}
              </span>
            </div>
          </div>
          <textarea
            rows={5}
            required
            maxLength={maxChars}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Dijual cepat rumah hunian idaman bergaya minimalis di Klaster Dutamas, Batam Centre. Berlokasi strategis di lingkungan prestisius dengan penjagaan keamanan ketat 24 jam serta one gate system..."
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white p-3.5 text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] focus:outline-hidden sm:text-sm"
          />
        </div>
      </div>
    </div>
  );
}

interface CompletionItem {
  id: string;
  label: string;
  isComplete: boolean;
  isOptional?: boolean;
}

interface CardCompletionSidebarProps {
  items: CompletionItem[];
  percent: number;
  onPublish: () => void;
  onSaveDraft?: () => void;
  isPublishing?: boolean;
  isSavingDraft?: boolean;
}

function CardCompletionSidebar({
  items,
  percent,
  onPublish,
  onSaveDraft,
  isPublishing = false,
  isSavingDraft = false,
}: CardCompletionSidebarProps) {
  const t = useTranslations("dashboard");
  return (
    <div className="sticky top-6 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
      {/* Header & Percentage */}
      <div className="flex items-center justify-between">
        <h3 className="text-[11px] font-bold tracking-wider text-slate-800 uppercase">
          {t("dataCompletion")}
        </h3>
        <span className="text-xs font-bold text-sky-700">{t("dataCompletionPercent", { percent })}</span>
      </div>

      {/* Progress Bar */}
      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-[#0284C7] transition-all duration-500 ease-out"
          style={{ width: `${percent}%` }}
        />
      </div>

      {/* Checklist items */}
      <ul className="mt-4 space-y-2.5 text-xs">
        {items.map((item) => (
          <li key={item.id} className="flex items-start gap-2.5">
            {item.isComplete ? (
              <LuCircleCheck className="size-4 shrink-0 text-emerald-500" aria-hidden />
            ) : (
              <span className="mt-0.5 size-3.5 shrink-0 rounded-xs border border-slate-300 bg-white" />
            )}
            <span
              className={`leading-snug ${item.isComplete ? "font-medium text-slate-700" : "text-slate-400"}`}
            >
              {item.label}
            </span>
          </li>
        ))}
      </ul>

      {/* Action Buttons */}
      <div className="mt-6 space-y-2.5">
        <button
          type="button"
          onClick={onPublish}
          disabled={isPublishing || isSavingDraft}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0284C7] px-4 py-3 text-xs font-bold text-white shadow-xs transition-all hover:bg-[#0369A1] active:scale-[0.98] disabled:opacity-50 sm:text-sm"
        >
          <LuNavigation className="size-4 rotate-45 text-white" aria-hidden />
          <span>{isPublishing ? "Memproses..." : t("publishListing")}</span>
        </button>

        {onSaveDraft && (
          <button
            type="button"
            onClick={onSaveDraft}
            disabled={isSavingDraft || isPublishing}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-2xs transition-all hover:bg-slate-50 active:scale-[0.98] disabled:opacity-50 sm:text-sm"
          >
            <LuSave className="size-3.5 text-slate-500" aria-hidden />
            <span>{isSavingDraft ? t("savingDraft") : t("saveDraft")}</span>
          </button>
        )}

        <NextLink
          href="/properties"
          className="mt-3 block text-center text-xs font-semibold text-rose-500 transition-colors hover:text-rose-600 hover:underline"
        >
          {t("cancelAndDiscard")}
        </NextLink>
      </div>
    </div>
  );
}

interface CardLocationProps {
  district: string;
  setDistrict: (district: string) => void;
  postalCode: string;
  setPostalCode: (code: string) => void;
  address: string;
  setAddress: (address: string) => void;
  latitude: number | null;
  longitude: number | null;
  setCoordinates: (lat: number, lng: number) => void;
}

const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-hidden";

const lockedClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-600";

/** Kartu Lokasi form properti (PRD PRP-03): wilayah terkunci Kota Batam, titik dipilih di peta satelit. */
function CardLocation({
  district,
  setDistrict,
  postalCode,
  setPostalCode,
  address,
  setAddress,
  latitude,
  longitude,
  setCoordinates,
}: CardLocationProps) {
  const t = useTranslations("dashboard");
  const [mapsLink, setMapsLink] = useState("");
  const [linkError, setLinkError] = useState(false);
  const hasPoint = latitude !== null && longitude !== null;
  const lat = latitude ?? serviceCity.center.lat;
  const lng = longitude ?? serviceCity.center.lng;
  function applyMapsLink(value: string) {
    setMapsLink(value);
    if (!value.trim()) {
      setLinkError(false);
      return;
    }
    const parsed = parseCoordinates(value);
    setLinkError(!parsed);
    if (parsed) setCoordinates(parsed.lat, parsed.lng);
  }
  function updateAxis(axis: "lat" | "lng", raw: string) {
    const value = Number(raw);
    if (raw === "" || !Number.isFinite(value)) return;
    const limit = axis === "lat" ? 90 : 180;
    if (Math.abs(value) > limit) return;
    if (axis === "lat") setCoordinates(roundCoordinate(value), lng);
    else setCoordinates(lat, roundCoordinate(value));
  }
  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
      {/* Header */}
      <div className="flex items-start gap-3.5 border-b border-slate-100 pb-5">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-blue-100 bg-[#EBF5FF] text-[#2563EB]">
          <LuMapPin className="size-5" aria-hidden />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-900">{t("cardLocationTitle")}</h2>
          <p className="mt-0.5 text-xs text-slate-500">{t("cardLocationSubtitle")}</p>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        {/* Row 1: Provinsi & Kota (terkunci, PRD §4.1) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <span className="block text-xs font-bold text-slate-700">{t("province")} *</span>
            <p className={lockedClass}>{serviceProvince.name}</p>
          </div>
          <div>
            <span className="block text-xs font-bold text-slate-700">{t("cityDistrict")} *</span>
            <p className={lockedClass}>{serviceCity.name}</p>
          </div>
        </div>
        <p className="-mt-2 text-[11px] text-slate-500">
          {t("serviceAreaLockedHint", { city: serviceCity.name })}
        </p>

        {/* Row 2: Kecamatan & Kode Pos */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="property-district" className="block text-xs font-bold text-slate-700">
              {t("district")} *
            </label>
            <select
              id="property-district"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className={inputClass}
            >
              {serviceCity.districts.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="property-postal-code" className="block text-xs font-bold text-slate-700">
              {t("postalCode")}
            </label>
            <input
              id="property-postal-code"
              type="text"
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              placeholder={serviceCity.defaultPostalCode}
              className={inputClass}
            />
          </div>
        </div>

        {/* Row 3: Alamat Lengkap / Nama Klaster */}
        <div>
          <label htmlFor="property-address" className="block text-xs font-bold text-slate-700">
            {t("fullAddress")} *
          </label>
          <input
            id="property-address"
            type="text"
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder={serviceCity.addressPlaceholder}
            className={inputClass}
          />
        </div>

        {/* Row 4: Titik Koordinat — peta satelit, input manual, atau tempel tautan Google Maps */}
        <div className="space-y-3 rounded-xl border border-sky-100 bg-[#F0F7FF]/70 p-3.5">
          <div className="flex items-start gap-2.5">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-sky-100 text-sky-700">
              <LuLocateFixed className="size-4" aria-hidden />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900">{t("mapPickTitle")}</p>
              <p className="text-[11px] text-slate-500">{t("mapPickHint")}</p>
            </div>
          </div>

          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg border border-slate-200 sm:aspect-[16/8]">
            <CardLocationSatelliteMap
              latitude={lat}
              longitude={lng}
              zoom={hasPoint ? mapConfig.detailZoom : mapConfig.pickerZoom}
              onPick={setCoordinates}
              label={t("mapPickTitle")}
            />
            {!hasPoint && (
              <span className="pointer-events-none absolute top-2 left-2 z-[1000] rounded-md bg-amber-500 px-2 py-1 text-[11px] font-bold text-white shadow">
                {t("mapNotSet")}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="property-lat" className="block text-[11px] font-bold text-slate-700">
                {t("latitude")}
              </label>
              <input
                id="property-lat"
                type="number"
                inputMode="decimal"
                step="any"
                value={latitude ?? ""}
                placeholder={String(serviceCity.center.lat)}
                onChange={(e) => updateAxis("lat", e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="property-lng" className="block text-[11px] font-bold text-slate-700">
                {t("longitude")}
              </label>
              <input
                id="property-lng"
                type="number"
                inputMode="decimal"
                step="any"
                value={longitude ?? ""}
                placeholder={String(serviceCity.center.lng)}
                onChange={(e) => updateAxis("lng", e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="property-maps-link" className="block text-[11px] font-bold text-slate-700">
              {t("mapsLinkLabel")}
            </label>
            <div className="relative">
              <LuLink2
                className="pointer-events-none absolute top-1/2 left-3 mt-[3px] size-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden
              />
              <input
                id="property-maps-link"
                type="text"
                value={mapsLink}
                onChange={(e) => applyMapsLink(e.target.value)}
                placeholder={t("mapsLinkPlaceholder")}
                aria-invalid={linkError}
                aria-describedby="property-maps-link-hint"
                className={`${inputClass} pl-8`}
              />
            </div>
            <p
              id="property-maps-link-hint"
              className={`mt-1 text-[11px] ${linkError ? "font-semibold text-red-600" : "text-slate-500"}`}
            >
              {linkError ? t("mapsLinkInvalid") : t("mapsLinkHint")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

interface Props {
  latitude: number;
  longitude: number;
  zoom?: number;
  /** Diisi → peta bisa diklik & pin bisa digeser untuk memilih titik (PRP-03). */
  onPick?: (lat: number, lng: number) => void;
  /** Label aksesibel untuk peta & pin. */
  label: string;
  className?: string;
}

const PIN_HTML = `<div class="relative flex size-9 items-center justify-center">
  <span class="absolute inset-0 animate-ping rounded-full bg-blue-500/40"></span>
  <span class="relative flex size-8 items-center justify-center rounded-full border-2 border-white bg-blue-600 shadow-xl">
    <span class="size-2.5 rounded-full bg-white"></span>
  </span>
</div>`;

/** Peta Leaflet berlapis citra satelit + label tempat (PRD WEB-D-08). */
function CardLocationSatelliteMap({
  latitude,
  longitude,
  zoom = mapConfig.detailZoom,
  onPick,
  label,
  className,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const initial = useRef({ latitude, longitude, zoom, label, pickable: Boolean(onPick) });
  const onPickRef = useRef(onPick);
  useEffect(() => {
    onPickRef.current = onPick;
  }, [onPick]);
  // Inisialisasi sekali; Leaflet butuh `window` sehingga dimuat dinamis di klien.
  useEffect(() => {
    let cancelled = false;
    const init = initial.current;
    void import("leaflet").then((L) => {
      if (cancelled || !container.current || mapRef.current) return;
      const map = L.map(container.current, {
        center: [init.latitude, init.longitude],
        zoom: init.zoom,
        maxZoom: mapConfig.maxZoom,
        scrollWheelZoom: false,
      });
      L.tileLayer(mapConfig.satelliteTiles.url, {
        maxZoom: mapConfig.maxZoom,
        attribution: mapConfig.satelliteTiles.attribution,
      }).addTo(map);
      L.tileLayer(mapConfig.labelTiles.url, { maxZoom: mapConfig.maxZoom }).addTo(map);
      const icon = L.divIcon({ className: "", html: PIN_HTML, iconSize: [36, 36], iconAnchor: [18, 18] });
      const marker = L.marker([init.latitude, init.longitude], {
        icon,
        title: init.label,
        alt: init.label,
        draggable: init.pickable,
        autoPan: true,
      }).addTo(map);
      if (init.pickable) {
        const pick = (lat: number, lng: number) =>
          onPickRef.current?.(roundCoordinate(lat), roundCoordinate(lng));
        marker.on("dragend", () => {
          const p = marker.getLatLng();
          pick(p.lat, p.lng);
        });
        map.on("click", (e) => {
          marker.setLatLng(e.latlng);
          pick(e.latlng.lat, e.latlng.lng);
        });
      }
      mapRef.current = map;
      markerRef.current = marker;
    });
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);
  // Ikuti perubahan koordinat dari luar (input manual, tempel tautan, ganti listing).
  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;
    const current = marker.getLatLng();
    if (current.lat === latitude && current.lng === longitude) return;
    marker.setLatLng([latitude, longitude]);
    map.setView([latitude, longitude], Math.max(map.getZoom(), zoom));
  }, [latitude, longitude, zoom]);
  return (
    <div
      ref={container}
      role="region"
      aria-label={label}
      className={cn("isolate z-0 h-full w-full bg-slate-900", className)}
    />
  );
}

interface PhotoItem {
  id: string;
  url: string;
  name: string;
  size: string;
  isCover: boolean;
  rawFile?: File;
  isUploading?: boolean;
  progress?: number;
}

interface CardMediaProps {
  photos: PhotoItem[];
  setPhotos: React.Dispatch<React.SetStateAction<PhotoItem[]>>;
}

function CardMedia({ photos = [], setPhotos }: CardMediaProps) {
  const t = useTranslations("dashboard");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const readyCount = photos.filter((p) => !p.isUploading).length;
  const processCount = photos.filter((p) => p.isUploading).length;
  const handleMakeCover = (photoId: string) => {
    setPhotos((prev) =>
      prev.map((p) => ({
        ...p,
        isCover: p.id === photoId,
      })),
    );
  };
  const handleRemovePhoto = (photoId: string) => {
    setPhotos((prev) => {
      const remaining = prev.filter((p) => p.id !== photoId);
      // If removed was cover, make first remaining as cover
      if (remaining.length > 0 && !remaining.some((p) => p.isCover)) {
        if (remaining[0]) remaining[0].isCover = true;
      }
      return remaining;
    });
  };
  const handleFilesAdded = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const currentHasCover = photos.some((p) => p.isCover);
    const newItems: PhotoItem[] = Array.from(files).map((file, idx) => ({
      id: `new-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      url: URL.createObjectURL(file),
      name: file.name,
      size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
      isCover: !currentHasCover && idx === 0,
      rawFile: file,
    }));
    setPhotos((prev) => [...prev, ...newItems]);
  };
  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
      {/* Header */}
      <div className="flex flex-col gap-2 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-blue-100 bg-[#EBF5FF] text-[#2563EB]">
            <LuImage className="size-5" aria-hidden />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">{t("cardMediaTitle")}</h2>
            <p className="mt-0.5 text-xs text-slate-500">{t("cardMediaSubtitle")}</p>
          </div>
        </div>

        <span className="self-start rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-600 sm:self-auto">
          {t("maxPhotosHint")}
        </span>
      </div>

      <div className="mt-6 space-y-6">
        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFilesAdded(e.dataTransfer.files);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`cursor-pointer rounded-2xl border-2 border-dashed p-7 text-center transition-all ${isDragging ? "border-sky-500 bg-sky-50/70" : "border-sky-300 bg-[#F0F8FF]/40 hover:bg-sky-50/50"}`}
        >
          <input
            type="file"
            ref={fileInputRef}
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => handleFilesAdded(e.target.files)}
            className="hidden"
          />

          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-sky-100 text-sky-600">
            <LuCloudUpload className="size-6" aria-hidden />
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-600 sm:text-sm">
            Seret dan lepas foto listing ke area ini, atau{" "}
            <span className="font-bold text-sky-700 underline">klik untuk pilih file</span> dari komputer
          </p>
          <p className="mt-1 text-[11px] text-slate-400">{t("dropzoneSupported")}</p>
        </div>

        {/* Uploaded Photos Section */}
        <div>
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-800">
              {t("uploadedPhotosTitle", { ready: readyCount, process: processCount })}
            </h3>
            <span className="text-[11px] font-medium text-slate-400">{t("dragOrderHint")}</span>
          </div>

          {/* Grid of Photos */}
          <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.map((photo) => {
              if (photo.isUploading) {
                return (
                  <div
                    key={photo.id}
                    className="flex h-36 flex-col justify-between rounded-xl border border-sky-200 bg-sky-50/60 p-3.5"
                  >
                    <div className="flex items-center gap-2">
                      <LuLoaderCircle className="size-4 animate-spin text-sky-600" aria-hidden />
                      <span className="truncate text-xs font-bold text-slate-900">Mengunggah Foto...</span>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                        <span>{photo.progress ?? 87}%</span>
                        <span>2.2 MB / {photo.size}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-sky-200">
                        <div
                          className="h-full rounded-full bg-sky-600 transition-all duration-300"
                          style={{ width: `${photo.progress ?? 87}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              }
              return (
                <div
                  key={photo.id}
                  className="group relative h-36 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-2xs transition-all hover:shadow-xs"
                >
                  <Image
                    unoptimized
                    src={photo.url}
                    alt={photo.name}
                    fill
                    sizes="(max-width: 768px) 50vw, 33vw"
                    className="object-cover"
                  />

                  {/* Top Badges & Actions */}
                  <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/40 to-transparent p-2">
                    {photo.isCover ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                        <FaStar className="size-3 fill-current" aria-hidden />
                        <span>FOTO UTAMA (COVER)</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleMakeCover(photo.id)}
                        className="rounded-md bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 hover:bg-black/80"
                      >
                        Jadikan Cover
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(photo.id)}
                      title="Hapus foto"
                      className="rounded-md bg-black/60 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100 hover:bg-rose-600"
                    >
                      <LuTrash2 className="size-3" aria-hidden />
                    </button>
                  </div>
                </div>
              );
            })}

            {/* Add Photo Box */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex h-36 flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-4 text-center transition-colors hover:border-sky-400 hover:bg-sky-50/30"
            >
              <div className="flex size-8 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                <LuPlus className="size-4" aria-hidden />
              </div>
              <span className="mt-2 text-xs font-semibold text-slate-600">{t("addPhotoBox")}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface CardPricingProps {
  price: number;
  setPrice: (price: number) => void;
  listingType: ListingType;
  rentPeriod: RentPeriod | null;
  setRentPeriod: (period: RentPeriod | null) => void;
  isNegotiable: boolean;
  setIsNegotiable: (nego: boolean) => void;
}

function toTerbilang(num: number): string {
  if (num <= 0) return "Nol Rupiah";
  const units = [
    "",
    "Satu",
    "Dua",
    "Tiga",
    "Empat",
    "Lima",
    "Enam",
    "Tujuh",
    "Delapan",
    "Sembilan",
    "Sepuluh",
    "Sebelas",
  ];
  function terbilangHelper(n: number): string {
    if (n < 12) return units[n] ?? "";
    if (n < 20) return `${terbilangHelper(n - 10)} Belas`;
    if (n < 100) return `${terbilangHelper(Math.floor(n / 10))} Puluh ${terbilangHelper(n % 10)}`.trim();
    if (n < 200) return `Seratus ${terbilangHelper(n - 100)}`.trim();
    if (n < 1000) return `${terbilangHelper(Math.floor(n / 100))} Ratus ${terbilangHelper(n % 100)}`.trim();
    if (n < 2000) return `Seribu ${terbilangHelper(n - 1000)}`.trim();
    if (n < 1000000)
      return `${terbilangHelper(Math.floor(n / 1000))} Ribu ${terbilangHelper(n % 1000)}`.trim();
    if (n < 1000000000)
      return `${terbilangHelper(Math.floor(n / 1000000))} Juta ${terbilangHelper(n % 1000000)}`.trim();
    if (n < 1000000000000)
      return `${terbilangHelper(Math.floor(n / 1000000000))} Miliar ${terbilangHelper(n % 1000000000)}`.trim();
    return `${terbilangHelper(Math.floor(n / 1000000000000))} Triliun ${terbilangHelper(n % 1000000000000)}`.trim();
  }
  return `${terbilangHelper(num)} Rupiah`;
}

function CardPricing({
  price,
  setPrice,
  listingType,
  rentPeriod,
  setRentPeriod,
  isNegotiable,
  setIsNegotiable,
}: CardPricingProps) {
  const t = useTranslations("dashboard");
  const formattedValue = price > 0 ? price.toLocaleString("id-ID") : "";
  const spelledText = price > 0 ? toTerbilang(price) : "Nol Rupiah";
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, "");
    setPrice(raw ? parseInt(raw, 10) : 0);
  };
  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
      {/* Header */}
      <div className="flex items-start gap-3.5 border-b border-slate-100 pb-5">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-blue-100 bg-[#EBF5FF] text-[#2563EB]">
          <LuTag className="size-5" aria-hidden />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-900">{t("cardPricingTitle")}</h2>
          <p className="mt-0.5 text-xs text-slate-500">{t("cardPricingSubtitle")}</p>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        {/* Harga Properti (IDR) */}
        <div>
          <label className="block text-xs font-bold text-slate-700">{t("propertyPrice")} *</label>
          <div className="relative mt-1.5">
            <span className="absolute top-1/2 left-3.5 -translate-y-1/2 text-xs font-bold text-slate-500">
              Rp
            </span>
            <input
              type="text"
              required
              value={formattedValue}
              onChange={handleInputChange}
              placeholder="1.250.000.000"
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3.5 pl-10 text-xs font-bold text-slate-900 placeholder:text-slate-300 focus:border-sky-500 focus:outline-hidden sm:text-sm"
            />
          </div>

          {price > 0 && (
            <p className="mt-1.5 text-[11px] font-medium text-sky-700">
              {t("priceSpelledOut", {
                amount: price.toLocaleString("id-ID"),
                spelled: spelledText,
              })}
            </p>
          )}
        </div>

        {/* Kondisional: Periode Sewa jika Disewa */}
        {listingType === "rent" && (
          <div className="pt-1">
            <label className="block text-xs font-bold text-slate-700">Periode Sewa *</label>
            <div className="mt-1.5 grid max-w-xs grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRentPeriod("yearly")}
                className={`rounded-xl px-3 py-2 text-xs font-bold transition-all ${
                  rentPeriod === "yearly"
                    ? "border border-sky-600 bg-sky-50 text-sky-800 ring-1 ring-sky-500"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                Tahunan
              </button>
              <button
                type="button"
                onClick={() => setRentPeriod("monthly")}
                className={`rounded-xl px-3 py-2 text-xs font-bold transition-all ${
                  rentPeriod === "monthly"
                    ? "border border-sky-600 bg-sky-50 text-sky-800 ring-1 ring-sky-500"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                Bulanan
              </button>
            </div>
          </div>
        )}

        {/* Checkbox Nego */}
        <div className="flex items-center gap-2 pt-1">
          <input
            type="checkbox"
            id="isNegotiable"
            checked={isNegotiable}
            onChange={(e) => setIsNegotiable(e.target.checked)}
            className="size-4 rounded-md border-slate-300 text-sky-600 focus:ring-sky-500"
          />
          <label htmlFor="isNegotiable" className="cursor-pointer text-xs font-semibold text-slate-700">
            Harga Bisa Nego
          </label>
        </div>
      </div>
    </div>
  );
}

interface CardSpecsProps {
  propertyType: PropertyTypeSlug;
  landArea: number | "";
  setLandArea: (area: number | "") => void;
  buildingArea: number | "";
  setBuildingArea: (area: number | "") => void;
  bedrooms: number | "";
  setBedrooms: (n: number | "") => void;
  bathrooms: number | "";
  setBathrooms: (n: number | "") => void;
  maidBedrooms: number | "";
  setMaidBedrooms: (n: number | "") => void;
  floors: string;
  setFloors: (f: string) => void;
  carports: string;
  setCarports: (c: string) => void;
  electricity: string;
  setElectricity: (e: string) => void;
  waterSource: string;
  setWaterSource: (w: string) => void;
  certificate: string;
  setCertificate: (cert: string) => void;
  furnishing: string;
  setFurnishing: (furn: string) => void;
  facing: string;
  setFacing: (facing: string) => void;
  yearBuilt: string;
  setYearBuilt: (year: string) => void;
}

function CardSpecs({
  propertyType,
  landArea,
  setLandArea,
  buildingArea,
  setBuildingArea,
  bedrooms,
  setBedrooms,
  bathrooms,
  setBathrooms,
  maidBedrooms,
  setMaidBedrooms,
  floors,
  setFloors,
  carports,
  setCarports,
  electricity,
  setElectricity,
  waterSource,
  setWaterSource,
  certificate,
  setCertificate,
  furnishing,
  setFurnishing,
  facing,
  setFacing,
  yearBuilt,
  setYearBuilt,
}: CardSpecsProps) {
  const t = useTranslations("dashboard");
  const isApartment = propertyType === "apartemen";
  const isLand = propertyType === "tanah";
  const isKos = propertyType === "kos";
  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
      {/* Header */}
      <div className="flex items-start gap-3.5 border-b border-slate-100 pb-5">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-blue-100 bg-[#EBF5FF] text-[#2563EB]">
          <FaHouse className="size-5" aria-hidden />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-900">{t("cardSpecsTitle")}</h2>
          <p className="mt-0.5 text-xs text-slate-500">{t("cardSpecsSubtitle")}</p>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        {/* Row 1: LT & LB */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {!isApartment && (
            <div>
              <label className="block text-xs font-bold text-slate-700">{t("landArea")} *</label>
              <div className="relative mt-1.5">
                <input
                  type="number"
                  min={1}
                  value={landArea}
                  onChange={(e) => setLandArea(e.target.value ? parseFloat(e.target.value) : "")}
                  placeholder="120"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-10 pl-3.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-hidden"
                />
                <span className="absolute top-1/2 right-3.5 -translate-y-1/2 text-xs font-semibold text-slate-400">
                  m²
                </span>
              </div>
            </div>
          )}

          {!isLand && (
            <div>
              <label className="block text-xs font-bold text-slate-700">{t("buildingArea")} *</label>
              <div className="relative mt-1.5">
                <input
                  type="number"
                  min={1}
                  value={buildingArea}
                  onChange={(e) => setBuildingArea(e.target.value ? parseFloat(e.target.value) : "")}
                  placeholder="140"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-10 pl-3.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-hidden"
                />
                <span className="absolute top-1/2 right-3.5 -translate-y-1/2 text-xs font-semibold text-slate-400">
                  m²
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Row 2: KT & KM */}
        {!isLand && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700">
                {isKos ? "Total Kamar Kos" : t("bedrooms")} *
              </label>
              <input
                type="number"
                min={0}
                value={bedrooms}
                onChange={(e) => setBedrooms(e.target.value ? parseInt(e.target.value, 10) : "")}
                placeholder="3"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">{t("bathrooms")} *</label>
              <input
                type="number"
                min={0}
                value={bathrooms}
                onChange={(e) => setBathrooms(e.target.value ? parseInt(e.target.value, 10) : "")}
                placeholder="2"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-hidden"
              />
            </div>
          </div>
        )}

        {/* Row 3: Kamar Pembantu & Jumlah Lantai */}
        {!isLand && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700">{t("maidBedrooms")}</label>
              <input
                type="number"
                min={0}
                value={maidBedrooms}
                onChange={(e) => setMaidBedrooms(e.target.value ? parseInt(e.target.value, 10) : "")}
                placeholder="1"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                {isApartment ? "Lantai Unit (Tower)" : t("floors")}
              </label>
              <input
                type="text"
                value={floors}
                onChange={(e) => setFloors(e.target.value)}
                placeholder={isApartment ? "Lantai 15" : "2 Lantai"}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-hidden"
              />
            </div>
          </div>
        )}

        {/* Row 4: Carport & Daya Listrik */}
        {!isLand && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700">{t("carportCapacity")}</label>
              <input
                type="text"
                value={carports}
                onChange={(e) => setCarports(e.target.value)}
                placeholder="2 Mobil"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">{t("electricity")}</label>
              <select
                value={electricity}
                onChange={(e) => setElectricity(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-hidden"
              >
                <option value="2200">2.200 VA</option>
                <option value="1300">1.300 VA</option>
                <option value="3500">3.500 VA</option>
                <option value="4400">4.400 VA</option>
                <option value="5500">5.500 VA</option>
                <option value="7700">7.700 VA+</option>
              </select>
            </div>
          </div>
        )}

        {/* Row 5: Sumber Air & Legalitas Sertifikat */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {!isLand && (
            <div>
              <label className="block text-xs font-bold text-slate-700">{t("waterSource")}</label>
              <select
                value={waterSource}
                onChange={(e) => setWaterSource(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-hidden"
              >
                <option value="PDAM / ATB Batam">PDAM / ATB Batam</option>
                <option value="Sumur Bor / Tanah">Sumur Bor / Tanah</option>
                <option value="WTP Pengelola">WTP Pengelola Kawasan</option>
              </select>
            </div>
          )}

          <div className={isLand ? "sm:col-span-2" : ""}>
            <label className="block text-xs font-bold text-slate-700">{t("certificateLegal")} *</label>
            <select
              value={certificate}
              onChange={(e) => setCertificate(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-hidden"
            >
              <option value="shm">Sertifikat Hak Milik (SHM)</option>
              <option value="hgb">Hak Guna Bangunan (HGB)</option>
              <option value="strata">Strata Title (Hak Milik Apartemen)</option>
              <option value="girik">Girik / Adat</option>
              <option value="other">Lainnya</option>
            </select>
          </div>
        </div>

        {/* Row 6: Perabotan & Hadap Bangunan */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {!isLand && (
            <div>
              <label className="block text-xs font-bold text-slate-700">{t("furnishing")}</label>
              <select
                value={furnishing}
                onChange={(e) => setFurnishing(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-hidden"
              >
                <option value="semi_furnished">Semi Furnished</option>
                <option value="unfurnished">Unfurnished (Kosongan)</option>
                <option value="full_furnished">Fully Furnished (Lengkap Siap Huni)</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700">{t("facing")}</label>
            <select
              value={facing}
              onChange={(e) => setFacing(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-hidden"
            >
              <option value="north">Utara</option>
              <option value="south">Selatan</option>
              <option value="east">Timur</option>
              <option value="west">Barat</option>
              <option value="northeast">Timur Laut</option>
              <option value="northwest">Barat Laut</option>
              <option value="southeast">Tenggara</option>
              <option value="southwest">Barat Daya</option>
            </select>
          </div>
        </div>

        {/* Row 7: Tahun Dibangun / Renovasi */}
        {!isLand && (
          <div>
            <label className="block text-xs font-bold text-slate-700">{t("yearBuilt")}</label>
            <input
              type="text"
              value={yearBuilt}
              onChange={(e) => setYearBuilt(e.target.value)}
              placeholder="2025"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-hidden"
            />
          </div>
        )}
      </div>
    </div>
  );
}
