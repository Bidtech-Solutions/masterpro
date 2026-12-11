import type { Agent, AgentExitPreview } from "@/types/agent";

import { apiRequest, apiRequestEnvelope, type RequestOptions } from "./client";

export function previewAgentExit(id: string, exitedAt: string, signal?: AbortSignal) {
  return apiRequest<AgentExitPreview>(`/agents/${encodeURIComponent(id)}/exit/preview`, {
    method: "POST",
    body: { exited_at: exitedAt },
    signal,
  });
}

export function confirmAgentExit(id: string, preview: AgentExitPreview, reason: string) {
  return apiRequest<Agent>(`/agents/${encodeURIComponent(id)}/exit`, {
    method: "POST",
    body: { exited_at: preview.exited_at, reason, confirm: true, preview_key: preview.preview_key },
  });
}

export function listAgents(query: RequestOptions["query"], signal?: AbortSignal) {
  return apiRequestEnvelope<Agent[]>("/agents", { query, signal });
}

export async function listAgentDirectory(signal: AbortSignal): Promise<Agent[]> {
  const agents: Agent[] = [];
  let page = 1;
  while (true) {
    const result = await listAgents({ page, per_page: 100, sort: "name" }, signal);
    agents.push(...(result?.data ?? []));
    if (page >= (result?.meta?.total_pages ?? 1)) return agents;
    page += 1;
  }
}
