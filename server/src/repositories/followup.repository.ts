import type { Prisma } from '@prisma/client';
import { prisma } from '../db/prisma.js';
import type { ListFollowUpsQuery } from '../validation/followup.schema.js';
import type { Db } from './lead.repository.js';

const withLead = {
  lead: { select: { id: true, name: true, company: true, status: true } },
} satisfies Prisma.FollowUpInclude;

function buildWhere(query: ListFollowUpsQuery): Prisma.FollowUpWhereInput {
  const where: Prisma.FollowUpWhereInput = {};
  if (query.leadId) where.leadId = query.leadId;
  if (query.status) where.status = query.status;
  if (query.dueBefore || query.dueAfter) {
    where.dueAt = {
      ...(query.dueBefore && { lte: query.dueBefore }),
      ...(query.dueAfter && { gte: query.dueAfter }),
    };
  }
  return where;
}

export const followUpRepository = {
  async findMany(query: ListFollowUpsQuery) {
    const where = buildWhere(query);
    // Open tasks first, soonest due first — the order people work through them.
    const [items, total] = await prisma.$transaction([
      prisma.followUp.findMany({
        where,
        include: withLead,
        orderBy: [{ status: 'asc' }, { dueAt: 'asc' }],
        take: query.limit,
        skip: query.offset,
      }),
      prisma.followUp.count({ where }),
    ]);
    return { items, total };
  },

  findById(id: string, db: Db = prisma) {
    return db.followUp.findUnique({ where: { id }, include: withLead });
  },

  findPendingDuplicate(leadId: string, title: string, dueAt: Date) {
    return prisma.followUp.findFirst({
      where: {
        leadId,
        dueAt,
        status: 'pending',
        title: { equals: title, mode: 'insensitive' },
      },
      include: withLead,
    });
  },

  create(data: Prisma.FollowUpUncheckedCreateInput, db: Db = prisma) {
    return db.followUp.create({ data, include: withLead });
  },

  update(id: string, data: Prisma.FollowUpUncheckedUpdateInput, db: Db = prisma) {
    return db.followUp.update({ where: { id }, data, include: withLead });
  },

  async earliestPendingDueAt(leadId: string, db: Db = prisma): Promise<Date | null> {
    const next = await db.followUp.findFirst({
      where: { leadId, status: 'pending' },
      orderBy: { dueAt: 'asc' },
      select: { dueAt: true },
    });
    return next?.dueAt ?? null;
  },

  countPending(filter: Prisma.FollowUpWhereInput = {}) {
    return prisma.followUp.count({ where: { ...filter, status: 'pending' } });
  },
};
