import type { FollowUp, Lead } from '@prisma/client';
import { config } from '../config.js';

/*
 * Tool results use snake_case to match the tool inputs, and carry a link to
 * the record so Claude can hand the user something to click.
 */

const iso = (date: Date | null) => (date ? date.toISOString() : null);

export function leadUrl(id: string) {
  return `${config.publicUrl}/leads/${id}`;
}

export function presentLead(lead: Lead & { _count?: { followUps: number } }) {
  return {
    id: lead.id,
    name: lead.name,
    company: lead.company,
    email: lead.email,
    source: lead.source,
    notes: lead.notes,
    status: lead.status,
    next_follow_up_at: iso(lead.nextFollowUpAt),
    ...(lead._count && { open_follow_ups: lead._count.followUps }),
    created_at: iso(lead.createdAt),
    updated_at: iso(lead.updatedAt),
    dashboard_url: leadUrl(lead.id),
  };
}

type FollowUpWithLead = FollowUp & { lead?: { id: string; name: string; company: string | null } };

export function presentFollowUp(followUp: FollowUpWithLead) {
  return {
    id: followUp.id,
    lead_id: followUp.leadId,
    ...(followUp.lead && { lead_name: followUp.lead.name, lead_company: followUp.lead.company }),
    title: followUp.title,
    description: followUp.description,
    due_at: iso(followUp.dueAt),
    status: followUp.status,
    completed_at: iso(followUp.completedAt),
    dashboard_url: leadUrl(followUp.leadId),
  };
}
