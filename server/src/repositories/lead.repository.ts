import type { Prisma } from '@prisma/client';
import { prisma } from '../db/prisma.js';
import type { ListLeadsQuery } from '../validation/lead.schema.js';

export type Db = Prisma.TransactionClient | typeof prisma;

const withPendingCount = {
  _count: { select: { followUps: { where: { status: 'pending' } } } },
} satisfies Prisma.LeadInclude;

function buildWhere({ status, search }: ListLeadsQuery): Prisma.LeadWhereInput {
  const where: Prisma.LeadWhereInput = {};
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { company: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ];
  }
  return where;
}

export const leadRepository = {
  async findMany(query: ListLeadsQuery) {
    const where = buildWhere(query);
    const [items, total] = await prisma.$transaction([
      prisma.lead.findMany({
        where,
        include: withPendingCount,
        orderBy: { updatedAt: 'desc' },
        take: query.limit,
        skip: query.offset,
      }),
      prisma.lead.count({ where }),
    ]);
    return { items, total };
  },

  findById(id: string, db: Db = prisma) {
    return db.lead.findUnique({ where: { id } });
  },

  findWithFollowUps(id: string) {
    return prisma.lead.findUnique({
      where: { id },
      include: {
        followUps: { orderBy: [{ status: 'asc' }, { dueAt: 'asc' }] },
      },
    });
  },

  findByEmail(email: string) {
    return prisma.lead.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
    });
  },

  create(data: Prisma.LeadUncheckedCreateInput) {
    return prisma.lead.create({ data });
  },

  update(id: string, data: Prisma.LeadUncheckedUpdateInput, db: Db = prisma) {
    return db.lead.update({ where: { id }, data });
  },

  countByStatus() {
    return prisma.lead.groupBy({ by: ['status'], _count: { _all: true } });
  },
};
