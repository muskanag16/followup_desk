import { Prisma } from '@prisma/client';
import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError } from '../lib/errors.js';

interface ErrorBody {
  error: { code: string; message: string; fields?: Record<string, string> };
}

function body(code: string, message: string, fields?: Record<string, string>): ErrorBody {
  return { error: { code, message, ...(fields && { fields }) } };
}

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json(body('not_found', `No route for ${req.method} ${req.path}`));
};

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.status).json(body(err.code, err.message, err.fields));
    return;
  }

  // Malformed JSON body from express.json()
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json(body('invalid_json', 'Request body is not valid JSON.'));
    return;
  }

  if (err?.type === 'entity.too.large') {
    res.status(413).json(body('payload_too_large', 'Request body is too large.'));
    return;
  }

  // Record vanished between our existence check and the write.
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
    res.status(404).json(body('not_found', 'The record no longer exists.'));
    return;
  }

  console.error(`[${req.method} ${req.originalUrl}]`, err);
  res.status(500).json(body('internal_error', 'Something went wrong on our side. Please try again.'));
};
