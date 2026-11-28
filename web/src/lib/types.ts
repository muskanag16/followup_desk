export const LEAD_STATUSES = ['new', 'contacted', 'qualified', 'won', 'lost'] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export type FollowUpStatus = 'pending' | 'completed';
export type RecordOrigin = 'web' | 'claude' | 'seed';

export interface Lead {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  source: string | null;
  notes: string | null;
  status: LeadStatus;
  nextFollowUpAt: string | null;
  origin: RecordOrigin;
  createdAt: string;
  updatedAt: string;
  _count?: { followUps: number };
}

export interface FollowUp {
  id: string;
  leadId: string;
  title: string;
  description: string | null;
  dueAt: string;
  status: FollowUpStatus;
  completedAt: string | null;
  origin: RecordOrigin;
  createdAt: string;
  updatedAt: string;
  lead?: Pick<Lead, 'id' | 'name' | 'company' | 'status'>;
}

export interface LeadWithFollowUps extends Lead {
  followUps: FollowUp[];
}

export interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface Stats {
  totalLeads: number;
  leadsByStatus: Record<LeadStatus, number>;
  pendingFollowUps: number;
  overdueFollowUps: number;
}

export interface LeadInput {
  name: string;
  company: string | null;
  email: string | null;
  source: string | null;
  notes: string | null;
  status: LeadStatus;
  nextFollowUpAt: string | null;
}

export interface FollowUpInput {
  title: string;
  description: string | null;
  dueAt: string;
}
