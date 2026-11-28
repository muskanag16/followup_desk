import { z } from 'zod';
import { LEAD_STATUSES } from '../types/domain.js';
import { isoDateTime, optionalText, paginationFields, requiredText } from './common.js';

const email = z.preprocess(
  (value) => (typeof value === 'string' ? value.trim().toLowerCase() || null : value),
  z.email({ error: 'Must be a valid email address' }).max(254).nullish(),
);

const status = z.enum(LEAD_STATUSES, {
  error: `Status must be one of: ${LEAD_STATUSES.join(', ')}`,
});

const leadFields = {
  name: requiredText(120, 'Name'),
  company: optionalText(120),
  email,
  source: optionalText(80),
  notes: optionalText(5000),
  status,
  nextFollowUpAt: isoDateTime.nullish(),
};

export const createLeadSchema = z.object({
  ...leadFields,
  status: status.default('new'),
});

export const updateLeadSchema = z
  .object(leadFields)
  .partial()
  .refine((input) => Object.values(input).some((value) => value !== undefined), {
    message: 'Provide at least one field to update',
  });

export const listLeadsSchema = z.object({
  status: status.optional(),
  search: z.string().trim().max(100).optional(),
  ...paginationFields(100, 50),
});

export type CreateLeadInput = z.input<typeof createLeadSchema>;
export type UpdateLeadInput = z.input<typeof updateLeadSchema>;
export type ListLeadsInput = z.input<typeof listLeadsSchema>;
export type ListLeadsQuery = z.output<typeof listLeadsSchema>;
