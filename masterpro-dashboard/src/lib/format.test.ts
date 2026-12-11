import { describe, expect, it } from "vitest";

import { formatRupiah } from "./format";

describe("formatRupiah", () => {
  it("memakai pemisah ribuan titik dan awalan Rp", () => {
    expect(formatRupiah(18_000_000)).toBe("Rp 18.000.000");
    expect(formatRupiah(1_000_000_000)).toBe("Rp 1.000.000.000");
  });

  it("menangani nol dan nilai kecil", () => {
    expect(formatRupiah(0)).toBe("Rp 0");
    expect(formatRupiah(180_000)).toBe("Rp 180.000");
  });

  it("membuang pecahan (uang adalah integer rupiah)", () => {
    expect(formatRupiah(1234.9)).toBe("Rp 1.234");
  });
});
