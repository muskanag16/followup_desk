import { ZodError } from 'zod';

export type FieldErrors = Record<string, string>;

/**
 * Errors the service layer throws on purpose. Both the REST error handler and
 * the MCP tool wrapper know how to turn these into a user-facing message.
 */
export class AppError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
    readonly fields?: FieldErrors,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class NotFoundError extends AppError {
  constructor(entity: string, id: string) {
    super(`${entity} ${id} was not found.`, 404, 'not_found');
  }
}

export class ConflictError extends AppError {
  constructor(message: string, fields?: FieldErrors) {
    super(message, 409, 'conflict', fields);
  }
}

export class ValidationError extends AppError {
  constructor(fields: FieldErrors) {
    const summary = Object.entries(fields)
      .map(([field, message]) => (field ? `${field}: ${message}` : message))
      .join('; ');
    super(`Invalid input — ${summary}`, 400, 'validation_error', fields);
  }

  static fromZod(error: ZodError): ValidationError {
    const fields: FieldErrors = {};
    for (const issue of error.issues) {
      const key = issue.path.join('.');
      // Keep the first message per field; later ones are usually noise.
      if (!(key in fields)) fields[key] = issue.message;
    }
    return new ValidationError(fields);
  }
}
