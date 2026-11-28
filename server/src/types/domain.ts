import type { FollowUpStatus, LeadStatus, RecordOrigin } from '@prisma/client';

export type { FollowUpStatus, LeadStatus, RecordOrigin };

export const LEAD_STATUSES = ['new', 'contacted', 'qualified', 'won', 'lost'] as const satisfies readonly LeadStatus[];

export const FOLLOW_UP_STATUSES = ['pending', 'completed'] as const satisfies readonly FollowUpStatus[];

/** Who is making a change. Recorded on new records so the UI can tell them apart. */
export type Actor = Extract<RecordOrigin, 'web' | 'claude'>;
