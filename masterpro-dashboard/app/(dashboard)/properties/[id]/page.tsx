"use client";

import type { Availability, CommissionScheme, PropertyTakeover, Visibility } from "@/types/property";
import { useFormatter, useTranslations } from "next-intl";

import { LuArrowLeft, LuExternalLink } from "react-icons/lu";

import { useAuth } from "@/lib/auth";
import {
  confirmPropertySale,
  getClosingAgents,
  getDashboardProperty,
  getCommissionDefaults,
  getPropertySale,
  isApiError,
  listPropertyAudit,
  previewPropertySale,
  publishProperty,
  setPropertyAvailability,
  setPropertyVisibility,
  updateCommissionScheme,
  type AuditItem,
  type SaleAgent,
  type SaleDetail,
  type SaleInput,
  type SalePreview,
} from "@/lib/api";
import { formatRupiah } from "@/lib/utils";
import { type AgentOption } from "@/types/agent";
import { type DashboardPropertyDetail } from "@/types/property";

import NextLink from "next/link";
import { useParams } from "next/navigation";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";

import { AuditTable } from "../../audit/audit-table";
import { PropertyEditor, type PublishNotice } from "../property-editor";

const primaryActionClass =
  "inline-flex items-center gap-2 rounded-xl bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60";
const outlineActionClass =
  "inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60";

type LifecycleAction =
  { kind: "publish" } | { kind: "visibility"; to: Visibility } | { kind: "availability"; to: Availability };

type Tab = "info" | "commission" | "audit";

export default function PropertyDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const t = useTranslations("dashboard");
  const [property, setProperty] = useState<DashboardPropertyDetail | null>(null);
  const [failedId, setFailedId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("info");
  const [pending, setPending] = useState<LifecycleAction | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [publishNotice, setPublishNotice] = useState<PublishNotice | null>(null);
  const listing = property?.id === id ? property : null;
  const isAdmin = user?.role === "admin";
  const canEdit = isAdmin || Boolean(user?.agent && listing?.agent?.id === user.agent.id);
  const locked = listing ? listing.availability === "sold" || listing.availability === "inactive" : false;
  // Alasan listing (Terbuka/Tersewa) tidak tampil di website (PRD §7.2, visibilitas publik).
  const offlineReason: "draft" | "hidden" | "agentInactive" | null = !listing
    ? null
    : !listing.published
      ? "draft"
      : listing.visibility === "hidden"
        ? "hidden"
        : listing.agent?.status === "inactive"
          ? "agentInactive"
          : null;
  useEffect(() => {
    const controller = new AbortController();
    getDashboardProperty(id, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setProperty(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailedId(id);
      });
    return () => controller.abort();
  }, [id]);

  async function runAction(action: LifecycleAction) {
    if (!listing) return;
    setBusy(true);
    setNotice(null);
    setPublishNotice(null);
    try {
      const result =
        action.kind === "publish"
          ? await publishProperty(listing.id)
          : action.kind === "visibility"
            ? await setPropertyVisibility(listing.id, action.to)
            : await setPropertyAvailability(listing.id, action.to);
      setProperty(result);
      window.dispatchEvent(new CustomEvent("masterpro-summary-refresh"));
      setPending(null);
    } catch (err) {
      setPending(null);
      if (action.kind === "publish") {
        // Tampil di bawah tombol Publikasikan, lengkap dengan syarat yang belum terpenuhi.
        setPublishNotice(
          isApiError(err) && err.code === "PUBLISH_REQUIREMENTS_NOT_MET"
            ? { message: t("publishRequirementsFailed"), items: err.details.map((d) => d.message) }
            : { message: isApiError(err) ? err.message : t("lifecycleFailed"), items: [] },
        );
      } else {
        setNotice(isApiError(err) ? err.message : t("lifecycleFailed"));
      }
    } finally {
      setBusy(false);
    }
  }

  const confirmText = (action: LifecycleAction) =>
    action.kind === "publish"
      ? t("confirmPublish")
      : action.kind === "visibility"
        ? t(action.to === "public" ? "confirmShow" : "confirmHide")
        : action.to === "inactive"
          ? t("confirmDeactivate")
          : action.to === "rented"
            ? t("confirmRented")
            : t("confirmReopen");

  const availabilityLabel = (value: Availability) =>
    t(
      value === "open"
        ? "availabilityOpen"
        : value === "sold"
          ? "availabilitySold"
          : value === "rented"
            ? "availabilityRented"
            : "availabilityInactive",
    );

  const tabs: { id: Tab; label: string }[] = [
    { id: "info", label: t("tabInfo") },
    ...(isAdmin
      ? [
          { id: "commission" as const, label: t("tabCommission") },
          { id: "audit" as const, label: t("tabAudit") },
        ]
      : []),
  ];

  return (
    <div className="space-y-5">
      <NextLink
        href="/properties"
        className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700"
      >
        <LuArrowLeft className="size-4" aria-hidden />
        {t("backToProperties")}
      </NextLink>
      {listing ? (
        <>
          <header className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone={listing.published ? "info" : "warn"}>
                    {t(listing.published ? "badgePublished" : "badgeDraft")}
                  </StatusBadge>
                  {listing.published && (
                    <StatusBadge tone={listing.visibility === "public" ? "good" : "muted"}>
                      {t(listing.visibility === "public" ? "badgeVisible" : "badgeHidden")}
                    </StatusBadge>
                  )}
                  {listing.published && (
                    <StatusBadge tone={listing.availability === "open" ? "good" : "muted"}>
                      {availabilityLabel(listing.availability)}
                    </StatusBadge>
                  )}
                </div>
                <h1 className="font-display text-2xl font-bold break-words text-slate-900 sm:text-3xl">
                  {listing.title || listing.code}
                </h1>
                <p className="text-sm text-slate-600">
                  {listing.code} · {formatRupiah(listing.price)}
                </p>
                <PropertyTakeoverLabel takeover={listing.takeover} />
              </div>
              {canEdit && listing.published && (
                <div className="flex flex-wrap items-center gap-2">
                  {listing.visibility === "hidden" ? (
                    <button
                      type="button"
                      disabled={busy || locked}
                      onClick={() => setPending({ kind: "visibility", to: "public" })}
                      className={primaryActionClass}
                    >
                      {t("actionShow")}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy || locked}
                      onClick={() => setPending({ kind: "visibility", to: "hidden" })}
                      className={outlineActionClass}
                    >
                      {t("actionHide")}
                    </button>
                  )}
                  {listing.availability === "open" && listing.listing_type === "rent" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setPending({ kind: "availability", to: "rented" })}
                      className={outlineActionClass}
                    >
                      {t("actionMarkRented")}
                    </button>
                  )}
                  {listing.availability === "open" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setPending({ kind: "availability", to: "inactive" })}
                      className={outlineActionClass}
                    >
                      {t("actionDeactivate")}
                    </button>
                  )}
                  {/* Nonaktif final (PRD §7.2); buka kembali hanya saat masa sewa berakhir. */}
                  {listing.availability === "rented" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setPending({ kind: "availability", to: "open" })}
                      className={outlineActionClass}
                    >
                      {t("actionReopen")}
                    </button>
                  )}
                  {listing.public_url && listing.visibility === "public" && (
                    <a
                      href={listing.public_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700"
                    >
                      {t("previewLinkWeb")}
                      <LuExternalLink className="size-4" aria-hidden />
                    </a>
                  )}
                </div>
              )}
            </div>
            {locked && (
              <p
                role="status"
                className="rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
              >
                {t("lockedBanner", { status: availabilityLabel(listing.availability) })}
              </p>
            )}
            {!locked && offlineReason && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
              >
                <p>
                  {offlineReason === "draft"
                    ? t("draftNotice")
                    : offlineReason === "hidden"
                      ? t("hiddenNotice")
                      : t("agentInactiveNotice", { name: listing.agent?.name ?? "" })}
                </p>
                {offlineReason === "hidden" && canEdit && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setPending({ kind: "visibility", to: "public" })}
                    className={primaryActionClass}
                  >
                    {t("actionShow")}
                  </button>
                )}
              </div>
            )}
            {notice && (
              <p role="alert" className="text-sm text-rose-700">
                {notice}
              </p>
            )}
          </header>
          {isAdmin && (
            <PropertySale
              key={`sale-${listing.id}`}
              listing={listing}
              onConfirmed={(sale) => {
                setProperty((current) =>
                  current?.id === listing.id
                    ? {
                        ...current,
                        status: "sold",
                        availability: "sold",
                        visibility: "hidden",
                        price: sale.price_snapshot,
                        sale,
                        public_url: null,
                      }
                    : current,
                );
                window.dispatchEvent(new CustomEvent("masterpro-summary-refresh"));
              }}
            />
          )}
          <div role="tablist" className="flex flex-wrap gap-2 border-b border-slate-200">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => setTab(item.id)}
                className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold ${
                  tab === item.id
                    ? "border-sky-700 text-sky-700"
                    : "border-transparent text-slate-600 hover:text-slate-900"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          {tab === "info" &&
            (canEdit ? (
              <PropertyEditor
                key={`editor-${listing.id}`}
                listing={listing}
                locked={locked}
                onSaved={(detail) => setProperty((current) => (current?.id === detail.id ? detail : current))}
                onPublish={() => setPending({ kind: "publish" })}
                isPublishing={busy && pending?.kind === "publish"}
                publishNotice={publishNotice}
              />
            ) : (
              <p className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-700">
                {listing.description}
              </p>
            ))}
          {tab === "commission" && isAdmin && (
            <CommissionSchemeTab key={`commission-${listing.id}`} listing={listing} locked={locked} />
          )}
          {tab === "audit" && isAdmin && <PropertyAuditTab key={`audit-${listing.id}`} propertyId={listing.id} />}
          {pending && (
            <ConfirmDialog
              text={confirmText(pending)}
              busy={busy}
              onCancel={() => setPending(null)}
              onConfirm={() => void runAction(pending)}
            />
          )}
        </>
      ) : failedId === id ? (
        <p role="alert" className="text-sm text-rose-700">
          {t("listingLoadFailed")}
        </p>
      ) : (
        <p role="status" className="text-sm text-slate-600">
          {t("listingLoading")}
        </p>
      )}
    </div>
  );
}

function StatusBadge({ tone, children }: { tone: "good" | "info" | "warn" | "muted"; children: ReactNode }) {
  const palette = {
    good: "bg-emerald-100 text-emerald-800",
    info: "bg-sky-100 text-sky-800",
    warn: "bg-amber-100 text-amber-900",
    muted: "bg-slate-100 text-slate-700",
  }[tone];
  return <span className={`rounded-full px-3 py-1 text-xs font-bold ${palette}`}>{children}</span>;
}

function ConfirmDialog({
  text,
  busy,
  onCancel,
  onConfirm,
}: {
  text: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const t = useTranslations("dashboard");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="confirm-lifecycle-text"
      onCancel={(event) => {
        if (busy) event.preventDefault();
        else onCancel();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl backdrop:bg-slate-900/55"
    >
      <p id="confirm-lifecycle-text" className="text-sm text-slate-800">
        {text}
      </p>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" disabled={busy} onClick={onCancel} className={outlineActionClass}>
          {t("confirmCancel")}
        </button>
        <button type="button" disabled={busy} onClick={onConfirm} className={primaryActionClass}>
          {t("confirmYes")}
        </button>
      </div>
    </dialog>
  );
}

function CommissionSchemeTab({ listing, locked }: { listing: DashboardPropertyDetail; locked: boolean }) {
  const t = useTranslations("dashboard");
  const [defaults, setDefaults] = useState<CommissionScheme | null>(null);
  const initial = listing.commission_scheme;
  const percent = (bps: number) => String(bps / 100);
  const [gross, setGross] = useState(initial ? percent(initial.gross_bps) : "");
  const [listingSide, setListingSide] = useState(initial ? percent(initial.listing_side_bps) : "");
  const [agent, setAgent] = useState(initial ? percent(initial.agent_bps) : "");
  const [state, setState] = useState<"idle" | "saving" | "saved" | "invalid" | "failed">("idle");
  useEffect(() => {
    const controller = new AbortController();
    getCommissionDefaults(controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setDefaults(value);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);
  // Konversi satuan saja (persen ke basis point); rumus pembagian komisi hanya ada di backend.
  const toBps = (value: string) => Math.round(Number(value.replace(",", ".")) * 100);
  const closingSide =
    Number.isFinite(Number(listingSide.replace(",", "."))) && listingSide !== ""
      ? String(100 - Number(listingSide.replace(",", ".")))
      : "";
  async function save(event: FormEvent) {
    event.preventDefault();
    const scheme: CommissionScheme = {
      gross_bps: toBps(gross),
      listing_side_bps: toBps(listingSide),
      agent_bps: toBps(agent),
    };
    const valid = [scheme.gross_bps, scheme.listing_side_bps, scheme.agent_bps].every(
      (v) => Number.isInteger(v) && v >= 0 && v <= 10000,
    );
    if (!valid || scheme.gross_bps <= 0) {
      setState("invalid");
      return;
    }
    setState("saving");
    try {
      await updateCommissionScheme(listing.id, scheme);
      setState("saved");
    } catch {
      setState("failed");
    }
  }
  function reset() {
    if (!defaults) return;
    setGross(percent(defaults.gross_bps));
    setListingSide(percent(defaults.listing_side_bps));
    setAgent(percent(defaults.agent_bps));
    setState("idle");
  }
  const inputClass =
    "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 disabled:bg-slate-50";
  return (
    <form onSubmit={save} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
      <div>
        <h2 className="font-display text-lg font-bold text-slate-900">{t("commissionTitle")}</h2>
        <p className="mt-1 text-sm text-slate-600">{t("commissionIntro")}</p>
      </div>
      <fieldset disabled={locked || state === "saving"} className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold text-slate-700">
          {t("commissionGross")}
          <input
            inputMode="decimal"
            value={gross}
            onChange={(e) => setGross(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          {t("commissionAgent")}
          <input
            inputMode="decimal"
            value={agent}
            onChange={(e) => setAgent(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          {t("commissionListingSide")}
          <input
            inputMode="decimal"
            value={listingSide}
            onChange={(e) => setListingSide(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          {t("commissionClosingSide")}
          <input value={closingSide} readOnly disabled className={inputClass} />
        </label>
      </fieldset>
      <p className="text-xs text-slate-500">{t("commissionHint")}</p>
      {locked && (
        <p role="status" className="text-sm font-medium text-amber-900">
          {t("lockedBanner", {
            status: t(listing.availability === "sold" ? "availabilitySold" : "availabilityInactive"),
          })}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={locked || state === "saving"} className={primaryActionClass}>
          {t(state === "saving" ? "commissionSaving" : "commissionSave")}
        </button>
        <button type="button" disabled={locked || !defaults} onClick={reset} className={outlineActionClass}>
          {t("commissionReset")}
        </button>
        {state === "saved" && (
          <span role="status" className="text-sm font-semibold text-emerald-700">
            {t("commissionSaved")}
          </span>
        )}
        {state === "invalid" && (
          <span role="alert" className="text-sm text-rose-700">
            {t("commissionInvalid")}
          </span>
        )}
        {state === "failed" && (
          <span role="alert" className="text-sm text-rose-700">
            {t("lifecycleFailed")}
          </span>
        )}
      </div>
    </form>
  );
}

function PropertyAuditTab({ propertyId }: { propertyId: string }) {
  const [page, setPage] = useState(1);
  const [state, setState] = useState<{ items: AuditItem[]; totalPages: number } | "failed" | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    listPropertyAudit(propertyId, { page, per_page: 20 }, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setState({ items: result.items, totalPages: result.totalPages });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState("failed");
      });
    return () => controller.abort();
  }, [propertyId, page]);
  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
      <AuditTable state={state} page={page} setPage={setPage} showEntity={false} />
    </section>
  );
}

const entryLabels = {
  agent: "saleEntryAgent",
  referral: "saleEntryReferral",
  sharing: "saleEntrySharing",
  company_net: "saleEntryCompanyNet",
  company_side: "saleEntryCompanySide",
} as const;

const alertLabels = {
  PRICE_CHANGED: "salePriceChanged",
  SALE_PREVIEW_CHANGED: "salePreviewChanged",
  PROPERTY_ALREADY_SOLD: "saleAlreadyRecorded",
  CLOSING_AGENT_NOT_ACTIVE: "saleClosingInactive",
  AGENT_EXITED: "saleClosingInactive",
  INVALID_STATUS_TRANSITION: "saleStatusChanged",
} as const;

const primaryClass =
  "rounded-xl bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60";

const secondaryClass =
  "rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60";

interface Props {
  listing: DashboardPropertyDetail;
  onConfirmed: (detail: SaleDetail) => void;
}

function PropertySale({ listing, onConfirmed }: Props) {
  const t = useTranslations("dashboard");
  const dialog = useRef<HTMLDialogElement>(null);
  const optionRequest = useRef<AbortController | null>(null);
  const [options, setOptions] = useState<AgentOption[] | null>(null);
  const [optionError, setOptionError] = useState(false);
  const [closingId, setClosingId] = useState("");
  const [date, setDate] = useState("");
  const [review, setReview] = useState<{
    input: SaleInput;
    result: SalePreview;
  } | null>(null);
  const [busy, setBusy] = useState<"preview" | "confirm" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<SaleDetail | null>(null);
  const [detailError, setDetailError] = useState(false);
  const wibDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" });
  const today = wibDate.format(new Date());
  /** Tanggal terjual paling awal = hari listing dibuat (WIB), sama dengan aturan backend (API.md §14.1). */
  const earliest = wibDate.format(new Date(listing.created_at));
  useEffect(() => () => optionRequest.current?.abort(), []);
  const hasSale = Boolean(listing.sale);
  useEffect(() => {
    if (!hasSale) return;
    const controller = new AbortController();
    getPropertySale(listing.id, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setDetail(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setDetailError(true);
      });
    return () => controller.abort();
  }, [hasSale, listing.id]);
  function showError(err: unknown, fallback: "salePreviewFailed" | "saleSaveFailed") {
    if (isApiError(err) && err.details.some((detail) => detail.code === "before_listing")) {
      setError(t("saleDateBeforeListing", { date: earliest }));
    } else if (isApiError(err) && Object.prototype.hasOwnProperty.call(alertLabels, err.code)) {
      setError(t(alertLabels[err.code as keyof typeof alertLabels]));
    } else {
      setError(t(fallback));
    }
  }
  function open() {
    setClosingId("");
    setDate(today);
    setReview(null);
    setError(null);
    setOptions(null);
    setOptionError(false);
    dialog.current?.showModal();
    optionRequest.current?.abort();
    const controller = new AbortController();
    optionRequest.current = controller;
    getClosingAgents(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted)
          setOptions(result?.filter((agent) => agent.status === "active") ?? []);
      })
      .catch(() => {
        if (!controller.signal.aborted) setOptionError(true);
      });
  }
  async function preview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setReview(null);
    setBusy("preview");
    const input = { closing_agent_id: closingId || null, sold_at: date };
    try {
      setReview({ input, result: await previewPropertySale(listing.id, input) });
    } catch (err) {
      showError(err, "salePreviewFailed");
    } finally {
      setBusy(null);
    }
  }
  async function confirm() {
    if (!review || busy) return;
    setError(null);
    setBusy("confirm");
    try {
      const saved = await confirmPropertySale(listing.id, review.input, review.result);
      setDetail(saved);
      dialog.current?.close();
      onConfirmed(saved);
    } catch (err) {
      setReview(null);
      showError(err, "saleSaveFailed");
    } finally {
      setBusy(null);
    }
  }
  const company = t("companyListingAgent");
  const agentLabel = (agent: SaleAgent | null) => agent?.name ?? company;
  if (listing.availability === "sold") {
    return (
      <section
        aria-labelledby="sale-heading"
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7"
      >
        <h2 id="sale-heading" className="font-display text-lg font-bold text-slate-900">
          {t("saleDetailTitle")}
        </h2>
        {detail ? (
          <>
            <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
              {[
                [t("saleDate"), detail.sold_at],
                [t("salePrice"), formatRupiah(detail.price_snapshot)],
                [t("listingAgentLabel"), agentLabel(detail.listing_agent)],
                [t("saleClosingAgent"), agentLabel(detail.closing_agent)],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="font-semibold text-slate-700">{label}</dt>
                  <dd className="mt-1">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="font-semibold text-slate-900">
              {t("saleGross")}: {formatRupiah(detail.gross_commission)}
            </p>
            <ul className="divide-y divide-slate-100">
              {detail.entries.map((entry) => {
                const agent = entry.side === "listing" ? detail.listing_agent : detail.closing_agent;
                const leader = entry.side === "listing" ? detail.listing_leader : detail.closing_leader;
                const recipient = entry.kind === "agent" ? agent : leader;
                return (
                  <li key={entry.id} className="flex justify-between gap-3 py-2.5 text-sm">
                    <span>
                      {t(entry.side === "listing" ? "saleListingSide" : "saleClosingSide")} ·{" "}
                      {t(entryLabels[entry.kind])} · {entry.agent_id ? agentLabel(recipient) : company}
                    </span>
                    <strong className="shrink-0">{formatRupiah(entry.amount)}</strong>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <p role={detailError ? "alert" : "status"} className="text-sm text-slate-600">
            {t(!hasSale ? "saleLegacyStatus" : detailError ? "saleDetailFailed" : "listingLoading")}
          </p>
        )}
      </section>
    );
  }
  if (listing.listing_type !== "sale" || !listing.published || listing.availability !== "open") return null;
  return (
    <section
      aria-labelledby="sale-heading"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7"
    >
      <h2 id="sale-heading" className="font-display text-lg font-bold text-slate-900">
        {t("saleDetailTitle")}
      </h2>
      <button type="button" onClick={open} className={primaryClass}>
        {t("saleMarkSold")}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="confirm-sale-heading"
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 shadow-xl backdrop:bg-slate-900/55 sm:p-6"
      >
        <div className="space-y-4">
          <h3 id="confirm-sale-heading" className="font-display text-xl font-bold text-slate-900">
            {t("saleMarkSold")}
          </h3>
          <p className="text-sm text-slate-600">{listing.title}</p>
          <form onSubmit={preview} className="space-y-4">
            <fieldset disabled={busy !== null} className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-700">
                {t("saleClosingAgent")}
                <select
                  value={closingId}
                  onChange={(event) => {
                    setClosingId(event.target.value);
                    setReview(null);
                  }}
                  className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5"
                >
                  <option value="">{company}</option>
                  {options?.map((agent) => (
                    <option key={agent.id} value={agent.id}>
                      {agent.name}
                    </option>
                  ))}
                </select>
                {optionError && (
                  <span role="alert" className="mt-1 block text-xs text-rose-700">
                    {t("saleAgentOptionsFailed")}
                  </span>
                )}
              </label>
              <label className="text-sm font-semibold text-slate-700">
                {t("saleDate")}
                <input
                  type="date"
                  required
                  min={earliest}
                  max={today}
                  value={date}
                  onChange={(event) => {
                    setDate(event.target.value);
                    setReview(null);
                  }}
                  className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5"
                />
              </label>
            </fieldset>
            <button
              type="submit"
              disabled={busy !== null || (!options && !optionError)}
              className={secondaryClass}
            >
              {t(busy === "preview" ? "listingLoading" : "salePreview")}
            </button>
          </form>
          {review && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
              <p className="font-semibold">
                {t("salePrice")}: {formatRupiah(review.result.price_snapshot)}
              </p>
              <p className="font-semibold">
                {t("saleGross")}: {formatRupiah(review.result.gross_commission)}
              </p>
              {review.result.sides.map((side) => (
                <div key={side.side} className="border-t border-slate-200 pt-3">
                  <h4 className="font-semibold">
                    {t(side.side === "listing" ? "saleListingSide" : "saleClosingSide")} ·{" "}
                    {formatRupiah(side.amount)}
                  </h4>
                  {side.entries.map((entry) => (
                    <div key={entry.kind} className="mt-1 flex justify-between gap-2 text-slate-700">
                      <span>
                        {t(entryLabels[entry.kind])} ·{" "}
                        {entry.beneficiary.type === "company"
                          ? company
                          : agentLabel(entry.kind === "agent" ? side.agent : side.leader)}
                      </span>
                      <span className="shrink-0 font-semibold">{formatRupiah(entry.amount)}</span>
                    </div>
                  ))}
                </div>
              ))}
              {[...new Set(review.result.warnings.map(({ code }) => code))].map((code) => (
                <p key={code} className="text-xs text-slate-700">
                  {t(code === "LISTING_AGENT_EXITED" ? "saleListingExited" : "saleNoLeader")}
                </p>
              ))}
            </div>
          )}
          {review && <p className="text-sm text-slate-600">{t("saleConfirmDescription")}</p>}
          {error && (
            <p role="alert" className="text-sm text-rose-700">
              {error}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => dialog.current?.close()}
              className={secondaryClass}
            >
              {t("saleCancel")}
            </button>
            <button
              type="button"
              disabled={!review || busy !== null}
              onClick={() => void confirm()}
              className={primaryClass}
            >
              {t(busy === "confirm" ? "saleSaving" : "saleConfirm")}
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}

function PropertyTakeoverLabel({ takeover }: { takeover?: PropertyTakeover | null }) {
  const t = useTranslations("dashboard");
  const format = useFormatter();
  if (!takeover) return null;
  const date = format.dateTime(new Date(takeover.exited_at ?? takeover.taken_over_at), {
    dateStyle: "medium",
    timeZone: "Asia/Jakarta",
  });
  return (
    <p className="text-xs whitespace-normal text-slate-600">
      {t("propertyTakenOver", { name: takeover.original_agent.name, date })}
    </p>
  );
}
