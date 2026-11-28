import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { followUpService } from '../../services/followup.service.js';
import { presentFollowUp } from '../present.js';
import { ok, runTool } from '../respond.js';

export function registerCompleteFollowUp(server: McpServer) {
  server.registerTool(
    'complete_follow_up',
    {
      title: 'Complete follow-up task',
      description:
        'Mark a follow-up task as done, e.g. after the user says they sent the email or had the call. ' +
        'Safe to call more than once.',
      inputSchema: {
        follow_up_id: z.string().describe('Follow-up task id (UUID) from list_follow_ups or create_follow_up.'),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    (args) =>
      runTool(async () => {
        const followUp = await followUpService.complete(args.follow_up_id);
        return ok(`Follow-up "${followUp.title}" is marked as completed.`, {
          persisted: true,
          follow_up: presentFollowUp(followUp),
        });
      }),
  );
}
