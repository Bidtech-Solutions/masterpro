import type { CommissionSimulation, SimulatorQuery } from "@/types/simulator";

import { apiRequest } from "./client";

/** Simulator komisi publik (B9). Seluruh angka dihitung backend; frontend hanya menampilkan. */
export function simulateCommission(query: SimulatorQuery, signal: AbortSignal) {
  return apiRequest<CommissionSimulation>("/public/commission/simulate", { query, signal });
}
