import { Router } from 'express';
import { prisma } from '../db/prisma.js';
import { statsService } from '../services/stats.service.js';
import { followUpsRouter } from './followups.routes.js';
import { leadsRouter } from './leads.routes.js';

export const apiRouter = Router();

apiRouter.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', database: 'up', uptimeSeconds: Math.round(process.uptime()) });
  } catch (error) {
    console.error('Health check failed:', error);
    res.status(503).json({ status: 'degraded', database: 'down' });
  }
});

apiRouter.get('/stats', async (_req, res) => {
  res.json(await statsService.overview());
});

apiRouter.use('/leads', leadsRouter);
apiRouter.use('/follow-ups', followUpsRouter);
