"use client";

import { sharingThreshold, simulatorConfig } from "@/lib/config";
import {
  type CommissionSimulation,
  simulateCommission,
  type SimulatorQuery,
  type SimulatorWorkedBy,
} from "@/lib/api";
import { cn, formatRupiah } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { useEffect, useId, useState } from "react";

function LandingReveal() {
  useEffect(() => {
    if (
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (isIntersecting) {
          target.setAttribute("data-landing-reveal", "shown");
          observer.unobserve(target);
        }
      }
    });
    for (const section of document.querySelectorAll("[data-landing-reveal]")) {
      if (section.getBoundingClientRect().top >= window.innerHeight) {
        observer.observe(section);
      }
    }
    return () => observer.disconnect();
  }, []);
  return null;
}

const workers: SimulatorWorkedBy[] = ["agent", "company"];

const groupedNumber = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

type SideForm = {
  by: SimulatorWorkedBy;
  hasLeader: boolean;
};

type Outcome = {
  key: string;
  simulation?: CommissionSimulation;
  failed?: boolean;
};

/** Simulator komisi (B9): memanggil GET /public/commission/simulate; tidak ada rumus komisi di browser. */
function SimulatorSectionCommissionSimulator() {
  const t = useTranslations("landing");
  const [digits, setDigits] = useState(String(simulatorConfig.defaultPrice));
  const [listing, setListing] = useState<SideForm>({ by: "agent", hasLeader: true });
  const [closing, setClosing] = useState<SideForm>({ by: "agent", hasLeader: true });
  const [retry, setRetry] = useState(0);
  const [outcome, setOutcome] = useState<Outcome>();
  const price = Number(digits || "0");
  const priceError =
    digits === "" || price < 1
      ? "simulatorPriceRequired"
      : price > simulatorConfig.maxPrice
        ? "simulatorPriceMax"
        : null;
  const query: SimulatorQuery = {
    price,
    listing_by: listing.by,
    closing_by: closing.by,
    listing_has_leader: listing.hasLeader,
    closing_has_leader: closing.hasLeader,
  };
  const key = JSON.stringify([query, retry]);
  useEffect(() => {
    if (priceError) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void simulateCommission(JSON.parse(key)[0] as SimulatorQuery, controller.signal)
        .then((simulation) => {
          if (!controller.signal.aborted) setOutcome({ key, simulation });
        })
        .catch(() => {
          if (!controller.signal.aborted) setOutcome({ key, failed: true });
        });
    }, simulatorConfig.debounceMs);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, priceError]);
  const current = !priceError && outcome?.key === key ? outcome : undefined;
  const simulation = current?.simulation;
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start">
      <form
        className="space-y-5 rounded-lg border border-blue-100 bg-white p-5 shadow-card sm:p-6"
        onSubmit={(event) => event.preventDefault()}
        aria-label={t("simulatorFormLabel")}
      >
        <PriceField
          digits={digits}
          onChange={setDigits}
          errorKey={priceError}
          label={t("simulatorPriceLabel")}
          hint={t("simulatorPriceHint")}
          error={priceError ? t(priceError, { max: formatRupiah(simulatorConfig.maxPrice) }) : undefined}
        />
        <SideFieldset
          name="listing"
          legend={t("simulatorListingLegend")}
          value={listing}
          onChange={setListing}
          labels={{
            agent: t("simulatorWorkedByAgent"),
            company: t("simulatorWorkedByCompany"),
            leader: t("simulatorHasLeader"),
          }}
        />
        <SideFieldset
          name="closing"
          legend={t("simulatorClosingLegend")}
          value={closing}
          onChange={setClosing}
          labels={{
            agent: t("simulatorWorkedByAgent"),
            company: t("simulatorWorkedByCompany"),
            leader: t("simulatorHasLeader"),
          }}
        />
      </form>

      <div aria-live="polite" className="min-w-0">
        {simulation ? (
          <Result simulation={simulation} />
        ) : (
          <div
            role={current?.failed ? "alert" : "status"}
            className="grid min-h-48 place-items-center rounded-lg border border-dashed border-blue-200 bg-white/70 p-6 text-center text-sm text-slate-600"
          >
            <div className="space-y-3">
              <p>{t(priceError ?? (current?.failed ? "simulatorError" : "simulatorLoading"))}</p>
              {current?.failed && (
                <button
                  type="button"
                  className="rounded-full border border-blue-200 px-4 py-2 font-semibold text-blue-700 hover:bg-blue-50"
                  onClick={() => setRetry((value) => value + 1)}
                >
                  {t("simulatorRetry")}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function PriceField({
  digits,
  onChange,
  errorKey,
  label,
  hint,
  error,
}: {
  digits: string;
  onChange: (value: string) => void;
  errorKey: string | null;
  label: string;
  hint: string;
  error?: string;
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div>
      <label htmlFor={id} className="text-sm font-bold text-navy-900">
        {label}
      </label>
      <div
        className={cn(
          "mt-2 flex items-center rounded-md border bg-white px-3 focus-within:ring-2 focus-within:ring-blue-600",
          errorKey ? "border-red-400" : "border-blue-200",
        )}
      >
        <span className="font-display font-bold text-slate-600" aria-hidden>
          Rp
        </span>
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          aria-invalid={Boolean(errorKey)}
          aria-describedby={hintId}
          className="min-h-12 w-full bg-transparent px-2 font-display text-lg font-extrabold text-navy-900 tabular-nums outline-none"
          value={digits === "" ? "" : groupedNumber.format(Number(digits))}
          onChange={(event) =>
            onChange(event.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 13))
          }
        />
      </div>
      <p
        id={hintId}
        role={error ? "alert" : undefined}
        className={cn("mt-1.5 text-sm", error ? "text-red-700" : "text-slate-600")}
      >
        {error ?? hint}
      </p>
    </div>
  );
}

function SideFieldset({
  name,
  legend,
  value,
  onChange,
  labels,
}: {
  name: string;
  legend: string;
  value: SideForm;
  onChange: (value: SideForm) => void;
  labels: {
    agent: string;
    company: string;
    leader: string;
  };
}) {
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-bold text-navy-900">{legend}</legend>
      <div className="grid grid-cols-2 gap-2">
        {workers.map((option) => (
          <label
            key={option}
            className={cn(
              "flex min-h-11 cursor-pointer items-center justify-center rounded-md border px-3 text-sm font-semibold focus-within:ring-2 focus-within:ring-blue-600",
              value.by === option
                ? "border-navy-800 bg-navy-900 text-white"
                : "border-blue-200 bg-white text-navy-900 hover:bg-blue-50",
            )}
          >
            <input
              type="radio"
              className="sr-only"
              name={`simulator-${name}`}
              checked={value.by === option}
              onChange={() => onChange({ ...value, by: option })}
            />
            {labels[option]}
          </label>
        ))}
      </div>
      {value.by === "agent" && (
        <label className="flex min-h-9 cursor-pointer items-center gap-2.5 text-sm text-slate-700">
          <input
            type="checkbox"
            className="size-4 accent-blue-700"
            checked={value.hasLeader}
            onChange={(event) => onChange({ ...value, hasLeader: event.target.checked })}
          />
          {labels.leader}
        </label>
      )}
    </fieldset>
  );
}

function Result({ simulation }: { simulation: CommissionSimulation }) {
  const t = useTranslations("landing");
  const { rates, totals } = simulation;
  const leaderTotal = totals.referral + totals.sharing;
  const summary = [
    { label: t("simulatorTotalAgent"), amount: totals.agent, highlight: true },
    { label: t("simulatorTotalLeader"), amount: leaderTotal },
    { label: t("simulatorTotalCompany"), amount: totals.company },
  ];
  return (
    <div className="space-y-4">
      <div className="rounded-lg bg-navy-900 p-5 text-white sm:p-6">
        <p className="text-sm text-blue-100">{t("commissionGrossLabel", { percent: rates.gross_percent })}</p>
        <p className="mt-1 font-display text-price-lg font-extrabold tracking-tight text-sky-300 tabular-nums">
          {formatRupiah(simulation.gross_commission)}
        </p>
      </div>
      <dl className="grid gap-3 sm:grid-cols-3">
        {summary.map(({ label, amount, highlight }) => (
          <div
            key={label}
            className={cn(
              "rounded-lg border p-4",
              highlight ? "border-blue-300 bg-blue-50" : "border-blue-100 bg-white",
            )}
          >
            <dt className="text-sm text-slate-600">{label}</dt>
            <dd className="mt-1 font-display text-xl font-extrabold text-navy-900 tabular-nums">
              {formatRupiah(amount)}
            </dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-3 md:grid-cols-2">
        {simulation.sides.map((side) => {
          const percent = side.side === "closing" ? rates.closing_side_percent : rates.listing_side_percent;
          const rows =
            side.worked_by === "company"
              ? [{ label: t("simulatorRowCompanySide"), amount: side.company_side }]
              : [
                  { label: t("simulatorRowAgent", { percent: rates.agent_percent }), amount: side.agent },
                  { label: t("simulatorRowReferral"), amount: side.referral },
                  { label: t("simulatorRowSharing"), amount: side.sharing },
                  { label: t("simulatorRowCompanyNet"), amount: side.company_net },
                ];
          return (
            <section key={side.side} className="rounded-lg border border-blue-100 bg-white p-4">
              <h3 className="font-display text-base font-extrabold text-navy-900">
                {t(side.side === "closing" ? "simulatorSideClosing" : "simulatorSideListing", { percent })}
              </h3>
              <p className="text-sm text-slate-600">
                {t(side.worked_by === "agent" ? "simulatorByAgent" : "simulatorByCompany")} ·{" "}
                {formatRupiah(side.amount)}
              </p>
              <dl className="mt-3 divide-y divide-blue-50 text-sm">
                {rows.map(({ label, amount }) => (
                  <div key={label} className="flex items-baseline justify-between gap-3 py-2">
                    <dt className="text-slate-600">{label}</dt>
                    <dd className="font-semibold text-navy-900 tabular-nums">{formatRupiah(amount)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          );
        })}
      </div>
      <p className="text-sm leading-relaxed text-slate-600">
        {t("simulatorSharingNote", {
          referral: rates.referral_percent,
          sharing: rates.sharing_percent,
          threshold: formatRupiah(sharingThreshold),
        })}
      </p>
      <p className="text-sm leading-relaxed text-slate-600">{t("simulatorDisclaimer")}</p>
    </div>
  );
}

export { LandingReveal, SimulatorSectionCommissionSimulator };
