import type { Lead } from '@prisma/client';
import { ConflictError, NotFoundError } from '../lib/errors.js';
import { leadRepository } from '../repositories/lead.repository.js';
import type { Actor } from '../types/domain.js';
import { parseId, parseOrThrow } from '../validation/common.js';
import {
  createLeadSchema,
  listLeadsSchema,
  updateLeadSchema,
  type CreateLeadInput,
  type ListLeadsInput,
  type UpdateLeadInput,
} from '../validation/lead.schema.js';

/**
 * Thrown when a lead with the same email already exists. The REST API turns
 * this into a 409; the MCP tool hands the existing lead back to Claude so a
 * retried or repeated request doesn't create a second copy.
 */
export class DuplicateLeadError extends ConflictError {
  constructor(readonly existing: Lead) {
    super(`A lead with the email ${existing.email} already exists (${existing.name}).`, {
      email: `Already used by ${existing.name}`,
    });
  }
}

export const leadService = {
  async list(input: ListLeadsInput = {}) {
    const query = parseOrThrow(listLeadsSchema, input);
    const { items, total } = await leadRepository.findMany(query);
    return { items, total, limit: query.limit, offset: query.offset };
  },

  async get(rawId: unknown) {
    const id = parseId(rawId);
    const lead = await leadRepository.findWithFollowUps(id);
    if (!lead) throw new NotFoundError('Lead', id);
    return lead;
  },

  async create(input: CreateLeadInput, actor: Actor) {
    const data = parseOrThrow(createLeadSchema, input);

    if (data.email) {
      const existing = await leadRepository.findByEmail(data.email);
      if (existing) throw new DuplicateLeadError(existing);
    }

    return leadRepository.create({ ...data, origin: actor });
  },

  async update(rawId: unknown, input: UpdateLeadInput) {
    const id = parseId(rawId);
    const changes = parseOrThrow(updateLeadSchema, input);

    const current = await leadRepository.findById(id);
    if (!current) throw new NotFoundError('Lead', id);

    if (changes.email && changes.email !== current.email?.toLowerCase()) {
      const clash = await leadRepository.findByEmail(changes.email);
      if (clash && clash.id !== id) throw new DuplicateLeadError(clash);
    }

    return leadRepository.update(id, changes);
  },
};
