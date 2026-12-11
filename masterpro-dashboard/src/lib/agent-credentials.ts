/** Memenuhi aturan password sambil memakai 128 bit acak untuk tiap password. */
export function generateInitialPassword(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return `Aa1!${Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}
