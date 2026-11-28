import { z } from 'zod';
import { FOLLOW_UP_STATUSES } from '../types/domain.js';
import { isoDateTime, optionalText, paginationFields, requiredText, uuid } from './common.js';

const status = z.enum(FOLLOW_UP_STATUSES, {
  error: `Status must be one of: ${FOLLOW_UP_STATUSES.join(', ')}`,
});

export const createFollowUpSchema = z.object({
  leadId: uuid,
  title: requiredText(160, 'Title'),
  description: optionalText(2000),
  dueAt: isoDateTime,
});

export const updateFollowUpSchema = z
  .object({
    title: requiredText(160, 'Title'),
    description: optionalText(2000),
    dueAt: isoDateTime,
    status,
  })
  .partial()
  .refine((input) => Object.values(input).some((value) => value !== undefined), {
    message: 'Provide at least one field to update',
  });

export const listFollowUpsSchema = z.object({
  leadId: uuid.optional(),
  status: status.optional(),
  dueBefore: isoDateTime.optional(),
  dueAfter: isoDateTime.optional(),
  ...paginationFields(200, 100),
});

export type CreateFollowUpInput = z.input<typeof createFollowUpSchema>;
export type UpdateFollowUpInput = z.input<typeof updateFollowUpSchema>;
export type ListFollowUpsInput = z.input<typeof listFollowUpsSchema>;
export type ListFollowUpsQuery = z.output<typeof listFollowUpsSchema>;
