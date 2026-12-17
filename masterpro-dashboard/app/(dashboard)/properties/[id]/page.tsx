"use client";

import type { PropertyTakeover } from "@/types/property";
import { useFormatter, useTranslations } from "next-intl";

import { LuArrowLeft, LuExternalLink } from "react-icons/lu";

import { useAuth } from "@/lib/auth";
import {
  confirmPropertySale,
  getClosingAgents,
  getDashboardProperty,
  getPropertySale,
  isApiError,
  previewPropertySale,
  type SaleAgent,
  type SaleDetail,
  type SaleInput,
  type SalePreview,
  updateOwnerContact,
} from "@/lib/api";
import { formatRupiah } from "@/lib/utils";
import { type AgentOption } from "@/types/agent";
import { type DashboardPropertyDetail } from "@/types/property";

import NextLink from "next/link";
import { useParams } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";

export default function PropertyDetailsPage() {
  const { id } = useParams<{
    id: string;
  }>();
  const { user } = useAuth();
  const t = useTranslations("dashboard");
  const [property, setProperty] = useState<DashboardPropertyDetail | null>(null);
  const [failedId, setFailedId] = useState<string | null>(null);
  const listing = property?.id === id ? property : null;
  const canEdit = user?.role === "admin" || Boolean(user?.agent && listing?.agent?.id === user.agent.id);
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
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
            <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">{listing.title}</h1>
            <p className="text-lg font-semibold text-slate-900">{formatRupiah(listing.price)}</p>
            <p className="text-sm text-slate-600">
              {[listing.address, listing.location.district, listing.location.city.name]
                .filter(Boolean)
                .join(", ")}
            </p>
            <p className="text-sm whitespace-pre-line text-slate-700">{listing.description}</p>
            <div className="flex flex-wrap items-end justify-between gap-4 border-t border-slate-100 pt-4">
              <div>
                <p className="text-xs font-semibold text-slate-500">{t("listingAgentLabel")}</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {listing.agent?.name ?? t("companyListingAgent")}
                </p>
                <PropertyTakeoverLabel takeover={listing.takeover} />
              </div>
              {listing.public_url && (
                <NextLink
                  href={listing.public_url}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700"
                >
                  {t("actionViewWeb")}
                  <LuExternalLink className="size-4" aria-hidden />
                </NextLink>
              )}
            </div>
          </section>
          {user?.role === "admin" && (
            <PropertySale
              key={listing.id}
              listing={listing}
              onConfirmed={(sale) => {
                setProperty((current) =>
                  current?.id === listing.id
                    ? { ...current, status: "sold", price: sale.price_snapshot, sale, public_url: null }
                    : current,
                );
                window.dispatchEvent(new CustomEvent("masterpro-summary-refresh"));
              }}
            />
          )}
          <section
            aria-labelledby="owner-heading"
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7"
          >
            <div>
              <h2 id="owner-heading" className="font-display text-lg font-bold text-slate-900">
                {t("ownerContactTitle")}
              </h2>
              <p className="mt-1 text-sm text-slate-600">{t("ownerContactDashboard")}</p>
            </div>
            {canEdit ? (
              <OwnerContactForm key={id} listing={listing} />
            ) : listing.owner_name || listing.owner_phone ? (
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="font-semibold text-slate-700">{t("ownerContactName")}</dt>
                  <dd className="mt-1">{listing.owner_name ?? t("listingOwnerMissing")}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-700">{t("ownerContactPhone")}</dt>
                  <dd className="mt-1">
                    {listing.owner_phone ? (
                      <a href={`tel:${listing.owner_phone}`} className="font-semibold text-sky-700">
                        {listing.owner_phone}
                      </a>
                    ) : (
                      t("listingOwnerMissing")
                    )}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="text-sm text-slate-600">{t("ownerContactEmpty")}</p>
            )}
          </section>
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

function OwnerContactForm({ listing }: { listing: DashboardPropertyDetail }) {
  const t = useTranslations("dashboard");
  const [name, setName] = useState(listing.owner_name ?? "");
  const [phone, setPhone] = useState(listing.owner_phone ?? "");
  const [state, setState] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState("saving");
    try {
      const result = await updateOwnerContact(listing.id, name, phone);
      setName(result.owner_name ?? "");
      setPhone(result.owner_phone ?? "");
      setState("saved");
    } catch {
      setState("failed");
    }
  }
  return (
    <form onSubmit={save} className="space-y-4">
      <fieldset disabled={state === "saving"}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-slate-700">
            {t("ownerContactName")}
            <input
              type="text"
              maxLength={120}
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900"
            />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            {t("ownerContactPhone")}
            <input
              type="tel"
              maxLength={20}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900"
            />
          </label>
        </div>
      </fieldset>
      <button
        type="submit"
        disabled={state === "saving"}
        className="rounded-xl bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60"
      >
        {t(state === "saving" ? "ownerContactSaving" : "ownerContactSave")}
      </button>
      {state === "saved" && (
        <p role="status" className="text-sm text-emerald-700">
          {t("ownerContactSaved")}
        </p>
      )}
      {state === "failed" && (
        <p role="alert" className="text-sm text-rose-700">
          {t("ownerContactFailed")}
        </p>
      )}
    </form>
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
  if (listing.status === "sold") {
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
  if (listing.listing_type !== "sale" || listing.status !== "active") return null;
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
