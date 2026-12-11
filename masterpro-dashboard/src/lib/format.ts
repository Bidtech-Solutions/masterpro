const rupiah = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

/** Format rupiah lengkap bahasa Indonesia, mis. 18000000 → "Rp 18.000.000". Uang selalu integer (API.md §1). */
export function formatRupiah(value: number): string {
  return `Rp ${rupiah.format(Math.trunc(value))}`;
}
