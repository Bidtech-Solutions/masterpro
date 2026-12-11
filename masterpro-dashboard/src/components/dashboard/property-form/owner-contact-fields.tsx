"use client";

import { useTranslations } from "next-intl";

interface Props {
  name: string;
  phone: string;
  onNameChange: (value: string) => void;
  onPhoneChange: (value: string) => void;
}

export function OwnerContactFields({ name, phone, onNameChange, onPhoneChange }: Props) {
  const t = useTranslations("dashboard");
  const inputClassName =
    "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900";

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="block text-sm font-semibold text-slate-700">
        {t("ownerContactName")}
        <input
          type="text"
          maxLength={120}
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
          className={inputClassName}
        />
      </label>
      <label className="block text-sm font-semibold text-slate-700">
        {t("ownerContactPhone")}
        <input
          type="tel"
          maxLength={20}
          value={phone}
          onChange={(event) => onPhoneChange(event.target.value)}
          className={inputClassName}
        />
      </label>
    </div>
  );
}
