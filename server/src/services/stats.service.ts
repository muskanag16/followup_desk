import { followUpRepository } from '../repositories/followup.repository.js';
import { leadRepository } from '../repositories/lead.repository.js';
import { LEAD_STATUSES, type LeadStatus } from '../types/domain.js';

export const statsService = {
  async overview() {
    const now = new Date();
    const [grouped, pendingFollowUps, overdueFollowUps] = await Promise.all([
      leadRepository.countByStatus(),
      followUpRepository.countPending(),
      followUpRepository.countPending({ dueAt: { lt: now } }),
    ]);

    const leadsByStatus = Object.fromEntries(LEAD_STATUSES.map((status) => [status, 0])) as Record<LeadStatus, number>;
    for (const row of grouped) leadsByStatus[row.status] = row._count._all;

    const totalLeads = Object.values(leadsByStatus).reduce((sum, count) => sum + count, 0);

    return { totalLeads, leadsByStatus, pendingFollowUps, overdueFollowUps };
  },
};
