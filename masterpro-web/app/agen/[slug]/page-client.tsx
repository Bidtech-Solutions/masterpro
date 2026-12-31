"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition, type FormEvent } from "react";
import { LuArrowUpDown, LuChevronDown, LuSearch } from "react-icons/lu";

import type { PublicSort } from "@/types/property";

const sortOptions = [
  { value: "newest", label: "sortNewest" },
  { value: "price_asc", label: "sortPriceAsc" },
  { value: "price_desc", label: "sortPriceDesc" },
] as const satisfies readonly { value: PublicSort; label: string }[];

/** Pencarian & urutan harga listing satu agen (PRD WEB-AG-02); hasilnya di URL `?q=&sort=`. */
export function AgentListingToolbar({ pathname, q, sort }: { pathname: string; q: string; sort: string }) {
  const t = useTranslations("agents");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function apply(form: HTMLFormElement) {
    const data = new FormData(form);
    const query = new URLSearchParams();
    const nextQ = String(data.get("q") ?? "").trim();
    const nextSort = String(data.get("sort"));
    if (nextQ) query.set("q", nextQ);
    if (nextSort !== "newest") query.set("sort", nextSort);
    const qs = query.toString();
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    apply(e.currentTarget);
  }

  const field =
    "h-11 w-full rounded-md border border-slate-200 bg-white text-sm font-medium text-slate-800 transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none";
  return (
    <form
      // Kunci ini mengisi ulang kotak saat URL berubah (tombol kembali, reset).
      key={`${q}|${sort}`}
      role="search"
      onSubmit={submit}
      aria-busy={isPending}
      className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto"
    >
      <div className="relative flex-1 lg:w-72 lg:flex-none">
        <input
          type="search"
          name="q"
          defaultValue={q}
          minLength={2}
          maxLength={100}
          autoComplete="off"
          aria-label={t("searchLabel")}
          placeholder={t("searchPlaceholder")}
          className={`${field} pr-12 pl-4 placeholder:text-slate-400`}
        />
        <button
          type="submit"
          aria-label={t("searchLabel")}
          title={t("searchLabel")}
          className="absolute top-1 right-1 grid size-9 place-items-center rounded-sm bg-blue-600 text-white transition hover:bg-blue-700 active:scale-95"
        >
          <LuSearch className="size-4" aria-hidden />
        </button>
      </div>
      <div className="relative sm:w-52">
        <LuArrowUpDown
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400"
          aria-hidden
        />
        <select
          name="sort"
          defaultValue={sort}
          onChange={(e) => e.currentTarget.form && apply(e.currentTarget.form)}
          aria-label={t("sortLabel")}
          className={`${field} cursor-pointer appearance-none pr-9 pl-10`}
        >
          {sortOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {t(o.label)}
            </option>
          ))}
        </select>
        <LuChevronDown
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-slate-400"
          aria-hidden
        />
      </div>
    </form>
  );
}
