import { prisma } from '../db/prisma.js';
import { NotFoundError } from '../lib/errors.js';
import { followUpRepository } from '../repositories/followup.repository.js';
import { leadRepository, type Db } from '../repositories/lead.repository.js';
import type { Actor } from '../types/domain.js';
import { parseId, parseOrThrow } from '../validation/common.js';
import {
  createFollowUpSchema,
  listFollowUpsSchema,
  updateFollowUpSchema,
  type CreateFollowUpInput,
  type ListFollowUpsInput,
  type UpdateFollowUpInput,
} from '../validation/followup.schema.js';

/**
 * A lead's "next follow-up" mirrors its earliest open task. Recomputing it on
 * every task change keeps the lead list honest without a background job.
 */
async function syncLeadNextFollowUp(leadId: string, db: Db) {
  const nextFollowUpAt = await followUpRepository.earliestPendingDueAt(leadId, db);
  await leadRepository.update(leadId, { nextFollowUpAt }, db);
}

export const followUpService = {
  async list(input: ListFollowUpsInput = {}) {
    const query = parseOrThrow(listFollowUpsSchema, input);
    const { items, total } = await followUpRepository.findMany(query);
    return { items, total, limit: query.limit, offset: query.offset };
  },

  /**
   * Returns `created: false` when an identical open task already exists, so a
   * retried MCP call or a double-clicked button doesn't produce duplicates.
   */
  async create(input: CreateFollowUpInput, actor: Actor) {
    const data = parseOrThrow(createFollowUpSchema, input);

    const lead = await leadRepository.findById(data.leadId);
    if (!lead) throw new NotFoundError('Lead', data.leadId);

    const duplicate = await followUpRepository.findPendingDuplicate(data.leadId, data.title, data.dueAt);
    if (duplicate) return { followUp: duplicate, created: false };

    const followUp = await prisma.$transaction(async (tx) => {
      const created = await followUpRepository.create({ ...data, origin: actor }, tx);
      await syncLeadNextFollowUp(data.leadId, tx);
      return created;
    });

    return { followUp, created: true };
  },

  async update(rawId: unknown, input: UpdateFollowUpInput) {
    const id = parseId(rawId);
    const { status, ...changes } = parseOrThrow(updateFollowUpSchema, input);

    const current = await followUpRepository.findById(id);
    if (!current) throw new NotFoundError('Follow-up', id);

    const statusChange =
      status && status !== current.status
        ? { status, completedAt: status === 'completed' ? new Date() : null }
        : {};

    return prisma.$transaction(async (tx) => {
      const updated = await followUpRepository.update(id, { ...changes, ...statusChange }, tx);
      await syncLeadNextFollowUp(current.leadId, tx);
      return updated;
    });
  },

  /** Completing an already-completed task is a no-op, not an error. */
  async complete(rawId: unknown) {
    const id = parseId(rawId);
    const current = await followUpRepository.findById(id);
    if (!current) throw new NotFoundError('Follow-up', id);
    if (current.status === 'completed') return current;
    return followUpService.update(id, { status: 'completed' });
  },
};
