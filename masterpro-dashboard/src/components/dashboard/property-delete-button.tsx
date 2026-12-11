"use client";

import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { type FormEvent, useId, useRef, useState } from "react";

import { deleteDashboardProperty } from "@/lib/api/properties";
import type { DashboardProperty } from "@/types/property";

const deleteConfirmation = "HAPUS";

interface Props {
  property: Pick<DashboardProperty, "id" | "title">;
  onDeleted: (id: string) => void;
}

export function PropertyDeleteButton({ property, onDeleted }: Props) {
  const t = useTranslations("dashboard");
  const headingId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [confirmation, setConfirmation] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [failed, setFailed] = useState(false);
  const confirmed = confirmation.trim() === deleteConfirmation;

  function open() {
    setConfirmation("");
    setFailed(false);
    dialog.current?.showModal();
    input.current?.focus();
  }

  async function remove(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!confirmed || deleting) return;

    setFailed(false);
    setDeleting(true);
    try {
      await deleteDashboardProperty(property.id);
      dialog.current?.close();
      onDeleted(property.id);
    } catch {
      setFailed(true);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        title={t("actionDelete")}
        aria-label={t("deleteListingActionLabel", { title: property.title })}
        className="rounded-lg p-1.5 text-rose-600 transition-colors hover:bg-rose-50 hover:text-rose-700"
      >
        <Trash2 className="size-3.5" aria-hidden />
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={headingId}
        onCancel={(event) => {
          if (deleting) event.preventDefault();
        }}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md rounded-2xl border border-slate-200 bg-white p-5 text-left whitespace-normal shadow-xl backdrop:bg-slate-900/55 sm:p-6"
      >
        <form onSubmit={remove} className="space-y-4">
          <div>
            <h2 id={headingId} className="font-display text-lg font-bold text-slate-900">
              {t("deleteListingActionLabel", { title: property.title })}
            </h2>
          </div>
          <label className="block text-sm font-semibold text-slate-700">
            {t("deleteListingConfirmation", { keyword: deleteConfirmation })}
            <input
              ref={input}
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              disabled={deleting}
              className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5"
            />
          </label>
          {failed && (
            <p role="alert" className="text-sm text-rose-700">
              {t("deleteListingFailed")}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={deleting}
              onClick={() => dialog.current?.close()}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              {t("cancel")}
            </button>
            <button
              type="submit"
              disabled={!confirmed || deleting}
              className="rounded-xl bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-800 disabled:opacity-60"
            >
              {t(deleting ? "deleteListingPending" : "actionDelete")}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
