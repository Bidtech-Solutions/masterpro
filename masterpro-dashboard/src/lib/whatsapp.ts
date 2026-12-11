/**
 * Tautan WhatsApp `https://wa.me/{nomor}?text={pesan}` (PRD §7.6). Nomor format internasional tanpa "+"
 * (mis. 6281234567890); pesan di-encode agar baris baru dan karakter khusus aman.
 */
export function whatsappUrl(number: string, message: string): string {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
