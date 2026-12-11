import type { Agent } from "./agent";

export interface NetworkSummary {
  member_count: number;
  accumulated_omset: number;
  sharing_balance: number;
  threshold: number;
  withdrawable: boolean;
  remaining_to_threshold: number;
  members: {
    agent_id: string;
    agent_code: string;
    name: string;
    status: Agent["status"];
    omset: number;
    joined_at: string | null;
  }[];
}
