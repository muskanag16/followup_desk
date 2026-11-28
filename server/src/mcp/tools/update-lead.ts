import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { leadService } from '../../services/lead.service.js';
import { presentLead } from '../present.js';
import { ok, runTool } from '../respond.js';
import { dateTimeArg, leadIdArg, leadStatusArg } from './shared.js';

export function registerUpdateLead(server: McpServer) {
  server.registerTool(
    'update_lead',
    {
      title: 'Update lead',
      description:
        'Change details of an existing lead, such as moving it to a new stage or adding notes. ' +
        'Only send the fields that change. Notes are replaced, not appended — include the existing ' +
        'notes if they should be kept. Send an empty string to clear an optional field.',
      inputSchema: {
        lead_id: leadIdArg,
        name: z.string().optional(),
        company: z.string().optional(),
        email: z.string().optional(),
        source: z.string().optional(),
        notes: z.string().optional(),
        status: leadStatusArg.optional(),
        next_follow_up_at: dateTimeArg('Next time to reach out').optional(),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    ({ lead_id, next_follow_up_at, ...fields }) =>
      runTool(async () => {
        const lead = await leadService.update(lead_id, {
          ...fields,
          // An empty string from Claude means "clear the date".
          nextFollowUpAt: next_follow_up_at === '' ? null : next_follow_up_at,
        });
        return ok(`Lead "${lead.name}" was updated.`, { persisted: true, lead: presentLead(lead) });
      }),
  );
}
