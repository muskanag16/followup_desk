/**
 * Loads a small, fictional sample pipeline so the dashboard isn't empty on
 * first visit. Safe to run repeatedly: it does nothing if leads already exist.
 * Pass --reset to wipe all leads and follow-ups first.
 */
import 'dotenv/config';
import { PrismaClient, type LeadStatus } from '@prisma/client';

const prisma = new PrismaClient();
const DAY = 24 * 60 * 60 * 1000;

/** A time `days` from now, snapped to 10:00 UTC so sample data looks tidy. */
function daysFromNow(days: number) {
  const date = new Date(Date.now() + days * DAY);
  date.setUTCHours(10, 0, 0, 0);
  return date;
}

interface SampleLead {
  name: string;
  company: string;
  email: string;
  source: string;
  status: LeadStatus;
  notes: string;
  followUps: { title: string; description?: string; dueInDays: number; done?: boolean }[];
}

const samples: SampleLead[] = [
  {
    name: 'Rohan Mehta',
    company: 'Northwind Studio',
    email: 'rohan@northwind.example',
    source: 'Referral',
    status: 'qualified',
    notes: 'Design agency, 12 people. Wants a monthly retainer for bookkeeping. Budget approved; decision by end of month.',
    followUps: [
      { title: 'Send retainer proposal', description: 'Two tiers: standard and with payroll.', dueInDays: 1 },
      { title: 'Intro call', dueInDays: -6, done: true },
    ],
  },
  {
    name: 'Emily Carter',
    company: 'Lumen Health',
    email: 'emily.carter@lumen.example',
    source: 'LinkedIn',
    status: 'contacted',
    notes: 'Replied to outreach. Interested in a website audit before their Q1 relaunch.',
    followUps: [{ title: 'Check in about audit scope', dueInDays: -1 }],
  },
  {
    name: 'Kenji Watanabe',
    company: 'Atlas Logistics',
    email: 'kenji@atlas.example',
    source: 'Website',
    status: 'new',
    notes: 'Filled the contact form asking about fleet reporting dashboards.',
    followUps: [{ title: 'First reply with case studies', dueInDays: 0 }],
  },
  {
    name: 'Sofia Alvarez',
    company: 'Verde Foods',
    email: 'sofia@verde.example',
    source: 'Conference',
    status: 'won',
    notes: 'Signed a 6-month engagement. Kickoff done.',
    followUps: [{ title: 'Kickoff meeting', dueInDays: -10, done: true }],
  },
  {
    name: 'Daniel Okafor',
    company: 'Brightline Legal',
    email: 'daniel@brightline.example',
    source: 'Cold email',
    status: 'lost',
    notes: 'Went with an in-house hire. Revisit in six months.',
    followUps: [],
  },
];

async function main() {
  const reset = process.argv.includes('--reset');

  if (reset) {
    await prisma.followUp.deleteMany();
    await prisma.lead.deleteMany();
    console.log('Cleared existing leads and follow-ups.');
  } else if ((await prisma.lead.count()) > 0) {
    console.log('Leads already exist; skipping seed. Use --reset to start over.');
    return;
  }

  for (const sample of samples) {
    const { followUps, ...lead } = sample;
    const openDates = followUps.filter((task) => !task.done).map((task) => daysFromNow(task.dueInDays));
    const nextFollowUpAt = openDates.length ? new Date(Math.min(...openDates.map(Number))) : null;

    await prisma.lead.create({
      data: {
        ...lead,
        origin: 'seed',
        nextFollowUpAt,
        followUps: {
          create: followUps.map((task) => ({
            title: task.title,
            description: task.description,
            dueAt: daysFromNow(task.dueInDays),
            status: task.done ? 'completed' : 'pending',
            completedAt: task.done ? daysFromNow(task.dueInDays) : null,
            origin: 'seed',
          })),
        },
      },
    });
  }

  console.log(`Seeded ${samples.length} sample leads.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
