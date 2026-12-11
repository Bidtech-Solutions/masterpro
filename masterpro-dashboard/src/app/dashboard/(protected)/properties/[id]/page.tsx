"use client";

import { ArrowLeft, ExternalLink } from "lucide-react";
import NextLink from "next/link";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { type FormEvent, useEffect, useState } from "react";

import { PropertySale } from "@/components/dashboard/property-sale";
import { PropertyTakeoverLabel } from "@/components/dashboard/property-takeover-label";
import { OwnerContactFields } from "@/components/dashboard/property-form/owner-contact-fields";
import { useAuth } from "@/hooks/use-auth";
import { getDashboardProperty, updateOwnerContact } from "@/lib/api/properties";
import { formatRupiah } from "@/lib/format";
import type { DashboardPropertyDetail } from "@/types/property";

export default function PropertyDetailsPage() {
  const { id } = useParams<{ id: string }>();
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
        href="/dashboard/properties"
        className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700"
      >
        <ArrowLeft className="size-4" />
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
                  <ExternalLink className="size-4" />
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
        <OwnerContactFields name={name} phone={phone} onNameChange={setName} onPhoneChange={setPhone} />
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
