import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import type { PropertyDetail } from "@/types/property";

import messages from "../../../messages/id.json";
import { PropertyDetailSidebar } from "./property-detail-sidebar";
import { PropertySpecs } from "./property-specs";

it("menampilkan judul properti dan nama agen tanpa kode di teks halaman publik", () => {
  const property = {
    title: "Rumah Uji",
    code: "MP-900001",
    price: 100_000_000,
    property_type: { slug: "rumah", name_id: "Rumah", name_en: "House" },
    location: {
      district: "Batam Kota",
      city: { name: "Kota Batam" },
      province: { name: "Kepulauan Riau" },
    },
    agent: { name: "Agen Uji", agent_code: "AG-9001", photo_url: null, whatsapp_number: "6281234567890" },
  } as PropertyDetail;

  const html = renderToStaticMarkup(
    <NextIntlClientProvider locale="id" messages={messages} timeZone="Asia/Jakarta">
      <PropertySpecs property={property} locale="id" />
      <PropertyDetailSidebar
        property={property}
        locale="id"
        shareUrl="https://example.test/properti/rumah-uji"
      />
    </NextIntlClientProvider>,
  );
  const visibleText = html.replace(/<[^>]*>/g, " ");
  expect(visibleText).toContain(property.title);
  expect(visibleText).toContain(property.agent.name);
  expect(visibleText).not.toContain(property.code);
  expect(visibleText).not.toContain(property.agent.agent_code);
});
