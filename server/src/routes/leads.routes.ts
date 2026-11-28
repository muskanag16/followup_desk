import { Router } from 'express';
import { leadService } from '../services/lead.service.js';

export const leadsRouter = Router();

leadsRouter.get('/', async (req, res) => {
  res.json(await leadService.list(req.query));
});

leadsRouter.post('/', async (req, res) => {
  const lead = await leadService.create(req.body, 'web');
  res.status(201).json(lead);
});

leadsRouter.get('/:id', async (req, res) => {
  res.json(await leadService.get(req.params.id));
});

leadsRouter.patch('/:id', async (req, res) => {
  res.json(await leadService.update(req.params.id, req.body));
});
