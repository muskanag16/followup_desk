import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { followUpService } from '../../services/followup.service.js';
import { presentFollowUp } from '../present.js';
import { ok, runTool } from '../respond.js';
import { dateTimeArg, leadIdArg } from './shared.js';

export function registerCreateFollowUp(server: McpServer) {
  server.registerTool(
    'create_follow_up',
    {
      title: 'Create follow-up task',
      description:
        'Add a follow-up task (call, email, meeting, send proposal…) to a lead. The lead must exist — ' +
        "create it or look up its id first. The lead's next follow-up date is updated automatically.",
      inputSchema: {
        lead_id: leadIdArg,
        title: z.string().describe('Short, action-oriented title, e.g. "Send pricing proposal".'),
        description: z
          .string()
          .optional()
          .describe('Talking points or context for whoever does the follow-up.'),
        due_at: dateTimeArg('When the task is due'),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    (args) =>
      runTool(async () => {
        const { followUp, created } = await followUpService.create(
          { leadId: args.lead_id, title: args.title, description: args.description, dueAt: args.due_at },
          'claude',
        );
        const summary = created
          ? `Follow-up "${followUp.title}" was saved for ${followUp.lead.name}.`
          : `An identical open follow-up already existed for ${followUp.lead.name}, so nothing new was created.`;
        return ok(summary, { persisted: created, follow_up: presentFollowUp(followUp) });
      }),
  );
}
