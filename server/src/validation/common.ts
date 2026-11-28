import { z } from 'zod';
import { ValidationError } from '../lib/errors.js';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Accepts a full ISO-8601 timestamp or a plain date (YYYY-MM-DD).
 *
 * Claude often sends just a date ("follow up on 2026-12-03"). A bare date is
 * pinned to 12:00 UTC so it shows up on the same calendar day for anyone
 * between UTC-11 and UTC+11, instead of sliding back a day in the Americas.
 */
export const isoDateTime = z
  .string()
  .trim()
  .transform((value, ctx) => {
    const normalized = DATE_ONLY.test(value) ? `${value}T12:00:00.000Z` : value;
    const parsed = new Date(normalized);
    if (Number.isNaN(parsed.getTime())) {
      ctx.addIssue({ code: 'custom', message: 'Must be an ISO-8601 date or date-time' });
      return z.NEVER;
    }
    return parsed;
  });

/**
 * Trimmed optional text. `undefined` means "leave unchanged" (matters for
 * partial updates); an empty string or null clears the field.
 */
export function optionalText(max: number) {
  return z
    .string()
    .trim()
    .max(max, `Must be ${max} characters or fewer`)
    .nullish()
    .transform((value) => (value === undefined ? undefined : value || null));
}

export function paginationFields(maxLimit: number, defaultLimit: number) {
  return {
    limit: z.coerce.number().int().min(1).max(maxLimit).default(defaultLimit),
    offset: z.coerce.number().int().min(0).default(0),
  };
}

export function requiredText(max: number, label: string) {
  return z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `Must be ${max} characters or fewer`);
}

export const uuid = z.uuid({ error: 'Must be a valid id' });

export function parseOrThrow<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (!result.success) throw ValidationError.fromZod(result.error);
  return result.data;
}

export function parseId(id: unknown): string {
  const result = uuid.safeParse(id);
  if (!result.success) throw new ValidationError({ id: `"${String(id)}" is not a valid id (expected a UUID)` });
  return result.data;
}
