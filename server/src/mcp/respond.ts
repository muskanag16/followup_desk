import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { AppError, ValidationError } from '../lib/errors.js';

const toSnakeCase = (field: string) => field.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

/** Validation messages name fields the way the tool arguments do (next_follow_up_at, not nextFollowUpAt). */
function describe(error: AppError): string {
  if (!(error instanceof ValidationError) || !error.fields) return error.message;
  const details = Object.entries(error.fields)
    .map(([field, message]) => (field ? `${toSnakeCase(field)}: ${message}` : message))
    .join('; ');
  return `Invalid input — ${details}`;
}

/** A one-line summary for the conversation, followed by the record as JSON. */
export function ok(summary: string, data: unknown): CallToolResult {
  return {
    content: [{ type: 'text', text: `${summary}\n\n${JSON.stringify(data, null, 2)}` }],
  };
}

export function fail(message: string): CallToolResult {
  return { isError: true, content: [{ type: 'text', text: message }] };
}

/**
 * Runs a tool body and converts expected failures (validation, not found,
 * conflicts) into tool errors Claude can read and correct. Anything else is
 * logged and reported generically so internals don't leak into the chat.
 */
export async function runTool(body: () => Promise<CallToolResult>): Promise<CallToolResult> {
  try {
    return await body();
  } catch (error) {
    if (error instanceof AppError) return fail(describe(error));
    console.error('[mcp] tool failed:', error);
    return fail('FollowUpDesk hit an unexpected error while saving. Please try again in a moment.');
  }
}
