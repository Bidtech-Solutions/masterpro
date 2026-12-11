import type { NetworkSummary } from "@/types/network";

import { apiRequest } from "./client";

export function getNetwork(agentId: string | undefined, signal: AbortSignal) {
  const path = agentId ? `/agents/${encodeURIComponent(agentId)}/network` : "/network/me";
  return apiRequest<NetworkSummary>(path, { signal });
}
