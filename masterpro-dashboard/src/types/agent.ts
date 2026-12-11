export interface AgentListingCounts {
  total: number;
  draft: number;
  active: number;
  sold: number;
  rented: number;
  inactive: number;
}

export interface AgentUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: "active" | "inactive";
  avatar_url: string | null;
  last_login_at: string | null;
}

export type AgentJoinMethod = "sponsoring" | "distribusi" | "generasi_pertama";

export interface AgentExitPreview {
  agent: { id: string; agent_code: string; name: string };
  exited_at: string;
  forfeited: { referral_unpaid: number; sharing_balance: number; total: number };
  member_count: number;
  members: { agent_id: string; agent_code: string; name: string }[];
  listings_taken_over: number;
  preview_key: string;
}

export interface AgentLeaderSummary {
  id: string;
  agent_code: string;
  name: string;
}

export interface Agent {
  id: string;
  agent_code: string;
  whatsapp_number: string;
  bio: string | null;
  service_area: string | null;
  joined_at: string | null;
  status: "active" | "inactive" | "exited";
  join_method: AgentJoinMethod;
  leader: AgentLeaderSummary | null;
  member_count: number;
  exited_at: string | null;
  user: AgentUser;
  listing_counts: AgentListingCounts;
  created_at: string;
  updated_at: string;
}

export interface AgentLeaderChange {
  id: string;
  from_leader: AgentLeaderSummary | null;
  to_leader: AgentLeaderSummary | null;
  join_method: AgentJoinMethod;
  changed_by: { id: string; name: string } | null;
  changed_at: string;
  reason: string | null;
}

export interface AgentOption {
  id: string;
  agent_code: string;
  name: string;
  status: "active" | "inactive";
}
