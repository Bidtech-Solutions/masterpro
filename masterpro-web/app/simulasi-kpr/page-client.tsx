"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";

import { kprDefaults, paths } from "@/lib/config";
import { calculateKpr, cn, formatPriceFull, formatPriceShort, type KprInput } from "@/lib/utils";

const groupDigits = new Intl.NumberFormat("id-ID");
const percent = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });

const fieldKeys = ["price", "downPaymentPercent", "tenorYears", "annualInterestPercent"] as const;
const sameInput = (a: KprInput, b: KprInput) => fieldKeys.every((k) => a[k] === b[k]);

/**
 * Kalkulator halaman Simulasi KPR (PRD WEB-K-01/02). Isian lokal sampai *Hitung KPR* ditekan;
 * isian terhitung ada di URL, dan server merender tabel banding serta saran listing darinya.
 */
export function KprCalculator({ input, calculated }: { input: KprInput; calculated: boolean }) {
  const t = useTranslations("kpr");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [form, setForm] = useState(input);
  const [priceError, setPriceError] = useState(false);
  // Isian mengikuti URL saat berpindah riwayat (tombol kembali).
  const [prevInput, setPrevInput] = useState(input);
  if (!sameInput(prevInput, input)) {
    setPrevInput(input);
    setForm(input);
  }
  const set = (patch: Partial<KprInput>) => setForm((f) => ({ ...f, ...patch }));

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (form.price < kprDefaults.minPrice) {
      setPriceError(true);
      document.getElementById("kpr-harga")?.focus();
      return;
    }
    const query = new URLSearchParams({
      harga: String(form.price),
      dp: String(form.downPaymentPercent),
      tenor: String(form.tenorYears),
      bunga: String(form.annualInterestPercent),
    });
    startTransition(() => router.push(`${paths.kpr}?${query}`, { scroll: false }));
  }

  const { ranges } = kprDefaults;
  const label = "text-[0.9375rem] font-semibold text-navy-900";
  const chip = (active: boolean) =>
    cn(
      "rounded-md font-semibold transition active:scale-95",
      active ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-700",
    );
  return (
    <form
      onSubmit={submit}
      className="mt-7 grid overflow-hidden rounded-lg bg-white shadow-[0_1px_2px_rgb(13_43_107/0.06),0_12px_32px_rgb(13_43_107/0.10)] md:mt-10 lg:grid-cols-[minmax(0,1fr)_28.75rem] lg:rounded-xl"
    >
      <div className="flex flex-col justify-between gap-7 px-5 py-6 md:gap-8 md:p-10">
        <div>
          <label htmlFor="kpr-harga" className={label}>
            {t("price")}
          </label>
          <div
            className={cn(
              "mt-2.5 flex h-14 items-center gap-2.5 rounded-md border bg-white px-3.5 focus-within:ring-2 min-[360px]:px-4.5",
              priceError
                ? "border-red-600 focus-within:ring-red-600/20"
                : "border-slate-300 focus-within:border-blue-600 focus-within:ring-blue-600/20",
            )}
          >
            <span className="font-semibold text-slate-500" aria-hidden>
              Rp
            </span>
            <input
              id="kpr-harga"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={form.price > 0 ? groupDigits.format(form.price) : ""}
              onChange={(e) => {
                setPriceError(false);
                set({ price: Math.min(kprDefaults.maxPrice, Number(e.target.value.replace(/\D/g, "")) || 0) });
              }}
              aria-invalid={priceError}
              aria-describedby={priceError ? "kpr-harga-error" : undefined}
              className="w-full min-w-0 bg-transparent font-display text-lg font-bold tracking-tight text-navy-900 outline-none min-[360px]:text-[1.375rem]"
            />
          </div>
          {priceError ? (
            <p id="kpr-harga-error" role="alert" className="mt-2 text-sm font-medium text-red-600">
              {t("priceMin", { min: formatPriceFull(kprDefaults.minPrice) })}
            </p>
          ) : null}
          <div
            role="group"
            aria-label={t("quickPrices")}
            className="mt-3 grid grid-cols-5 gap-1.5 sm:flex sm:flex-wrap sm:gap-2"
          >
            {kprDefaults.quickPrices.map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={form.price === v}
                onClick={() => {
                  setPriceError(false);
                  set({ price: v });
                }}
                className={cn(chip(form.price === v), "h-9 text-xs whitespace-nowrap min-[360px]:text-[0.8125rem] sm:px-3.5 sm:text-sm")}
              >
                {formatPriceShort(v).replace("Rp ", "")}
              </button>
            ))}
          </div>
        </div>

        <Slider
          id="kpr-dp"
          label={t("downPayment")}
          value={form.downPaymentPercent}
          range={ranges.downPaymentPercent}
          text={`${form.downPaymentPercent}% (${formatPriceFull(Math.round((form.price * form.downPaymentPercent) / 100))})`}
          onChange={(v) => set({ downPaymentPercent: v })}
        />

        <div role="group" aria-labelledby="kpr-tenor">
          <span id="kpr-tenor" className={label}>
            {t("tenor")}
          </span>
          <div className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {kprDefaults.tenorOptions.map((years) => (
              <button
                key={years}
                type="button"
                aria-label={t("years", { years })}
                aria-pressed={form.tenorYears === years}
                onClick={() => set({ tenorYears: years })}
                className={cn(chip(form.tenorYears === years), "h-12")}
              >
                {years}
              </button>
            ))}
          </div>
        </div>

        <Slider
          id="kpr-bunga"
          label={t("interest")}
          value={form.annualInterestPercent}
          range={ranges.annualInterestPercent}
          text={`${percent.format(form.annualInterestPercent)}%`}
          onChange={(v) => set({ annualInterestPercent: v })}
        />
      </div>

      <div className="flex flex-col bg-navy-950 px-5 py-7 text-white md:p-10">
        <Result input={calculated ? input : null} stale={!sameInput(form, input)} />
        <button
          type="submit"
          disabled={isPending}
          className="mt-7 h-13 w-full rounded-xl bg-blue-600 font-bold text-white transition hover:bg-blue-500 active:scale-[0.98] disabled:cursor-wait disabled:opacity-70"
        >
          {isPending ? t("calculating") : t("calculate")}
        </button>
      </div>
    </form>
  );
}

/** Panel hasil; `input` null = belum dihitung, `stale` = isian sudah berubah sejak dihitung. */
function Result({ input, stale }: { input: KprInput | null; stale: boolean }) {
  const t = useTranslations("kpr");
  const r = input ? calculateKpr({ ...input, maxInstallmentToIncome: kprDefaults.maxInstallmentToIncome }) : null;
  const principal = r ? Math.round((r.loanAmount / r.totalPayment) * 100) : 0;
  const rows = [
    { label: t("downPayment"), value: r?.downPayment },
    { label: t("loan"), value: r?.loanAmount },
    { label: t("totalInterest"), value: r ? r.totalPayment - r.loanAmount : undefined },
    { label: t("totalPayment"), value: r?.totalPayment },
    { label: t("minimumIncome"), value: r?.minimumIncome },
  ];
  const money = (v: number | undefined) => (v === undefined ? t("emptyValue") : formatPriceFull(v));
  const outdated = r !== null && stale;
  return (
    <div aria-live="polite">
      <p className="text-[0.9375rem] font-medium text-slate-300">{t("monthly")}</p>
      <p
        className={cn(
          "mt-2 font-display text-[1.75rem] leading-tight font-extrabold tracking-tight whitespace-nowrap transition-opacity min-[375px]:text-4xl sm:text-[2.75rem]",
          outdated && "opacity-40",
        )}
      >
        {money(r?.monthlyInstallment)}
      </p>
      <p className={cn("mt-2 text-sm", outdated ? "font-semibold text-sky-300" : "text-slate-300")}>
        {!input
          ? t("beforeCalculate")
          : outdated
            ? t("changed")
            : t("duration", { years: input.tenorYears, months: input.tenorYears * 12 })}
      </p>
      <div className={cn("transition-opacity", outdated && "opacity-40")}>
        <div className="mt-7 flex h-3 gap-[3px] overflow-hidden rounded-full bg-white/15" aria-hidden>
          {r ? (
            <>
              <span className="bg-blue-500" style={{ width: `${principal}%` }} />
              <span className="flex-1 bg-sky-300" />
            </>
          ) : null}
        </div>
        <div className="mt-3 flex h-5 justify-between text-[0.8125rem] text-slate-300">
          {r ? (
            <>
              <span className="flex items-center gap-2">
                <span className="size-2.5 rounded-[3px] bg-blue-500" aria-hidden />
                {t("principalShare", { percent: principal })}
              </span>
              <span className="flex items-center gap-2">
                <span className="size-2.5 rounded-[3px] bg-sky-300" aria-hidden />
                {t("interestShare", { percent: 100 - principal })}
              </span>
            </>
          ) : null}
        </div>
        <dl className="mt-6 border-t border-white/15 text-[0.9375rem]">
          {rows.map((row) => (
            <div key={row.label} className="flex justify-between gap-4 border-b border-white/15 py-3">
              <dt className="text-slate-300">{row.label}</dt>
              <dd className="font-semibold whitespace-nowrap">{money(row.value)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

interface SliderProps {
  id: string;
  label: string;
  value: number;
  /** Nilai yang ditampilkan dan dibacakan, mis. "20% (Rp 200.000.000)". */
  text: string;
  range: { min: number; max: number; step: number };
  onChange: (value: number) => void;
}

function Slider({ id, label, value, text, range, onChange }: SliderProps) {
  const filled = ((value - range.min) / (range.max - range.min)) * 100;
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-[0.9375rem] text-navy-900">
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        <span className="font-bold whitespace-nowrap">{text}</span>
      </div>
      <input
        id={id}
        type="range"
        min={range.min}
        max={range.max}
        step={range.step}
        value={value}
        aria-valuetext={text}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{
          background: `linear-gradient(to right, var(--color-blue-600) ${filled}%, var(--color-slate-200) ${filled}%)`,
        }}
        className="mt-5 mb-3 block h-2 w-full cursor-pointer appearance-none rounded-full focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-blue-600 [&::-moz-range-thumb]:size-4.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-3 [&::-moz-range-thumb]:border-blue-600 [&::-moz-range-thumb]:bg-white [&::-webkit-slider-thumb]:size-6 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-3 [&::-webkit-slider-thumb]:border-solid [&::-webkit-slider-thumb]:border-blue-600 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-md"
      />
      <div className="flex justify-between text-[0.8125rem] text-slate-500" aria-hidden>
        <span>{range.min}%</span>
        <span>{range.max}%</span>
      </div>
    </div>
  );
}
