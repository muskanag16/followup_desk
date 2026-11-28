import { z } from 'zod';
import { FOLLOW_UP_STATUSES, LEAD_STATUSES } from '../../types/domain.js';

// Field descriptions are what Claude reads when deciding how to call a tool,
// so they spell out formats and defaults rather than just naming the field.

export const dateTimeArg = (what: string) =>
  z
    .string()
    .describe(
      `${what}. ISO-8601 date (2026-12-01) or date-time with offset (2026-12-01T15:00:00+05:30). ` +
        'Resolve relative phrases like "tomorrow" or "next Friday" to an absolute date first.',
    );

export const leadStatusArg = z
  .enum(LEAD_STATUSES)
  .describe('Pipeline stage: new → contacted → qualified → won / lost.');

export const followUpStatusArg = z.enum(FOLLOW_UP_STATUSES).describe('pending (open) or completed.');

export const leadIdArg = z.string().describe('Lead id (UUID) as returned by create_lead or list_leads.');
