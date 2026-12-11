import { describe, expect, it } from "vitest";

import { whatsappUrl } from "./whatsapp";

describe("whatsappUrl", () => {
  it("membentuk tautan wa.me dengan pesan ter-encode", () => {
    const url = whatsappUrl("628117788990", "Halo Admin\nNama: …");
    expect(url.startsWith("https://wa.me/628117788990?text=")).toBe(true);
    expect(new URL(url).searchParams.get("text")).toBe("Halo Admin\nNama: …");
  });

  it("membersihkan karakter non-angka pada nomor", () => {
    expect(whatsappUrl("+62 811-7788-990", "x")).toBe("https://wa.me/628117788990?text=x");
  });
});
