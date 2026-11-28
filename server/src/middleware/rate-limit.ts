import rateLimit from 'express-rate-limit';

const message = (limit: string) => ({
  error: { code: 'rate_limited', message: `Too many requests (${limit}). Please slow down and retry shortly.` },
});

export const apiRateLimit = rateLimit({
  windowMs: 60_000,
  limit: 240,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: message('240 per minute'),
});

export const mcpRateLimit = rateLimit({
  windowMs: 60_000,
  limit: 120,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: message('120 per minute'),
});
