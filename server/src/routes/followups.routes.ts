import { Router } from 'express';
import { followUpService } from '../services/followup.service.js';

export const followUpsRouter = Router();

followUpsRouter.get('/', async (req, res) => {
  res.json(await followUpService.list(req.query));
});

followUpsRouter.post('/', async (req, res) => {
  const { followUp, created } = await followUpService.create(req.body, 'web');
  res.status(created ? 201 : 200).json(followUp);
});

followUpsRouter.patch('/:id', async (req, res) => {
  res.json(await followUpService.update(req.params.id, req.body));
});
