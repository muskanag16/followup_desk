import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { followUpService } from '../../services/followup.service.js';
import { presentFollowUp } from '../present.js';
import { ok, runTool } from '../respond.js';
import { dateTimeArg, followUpStatusArg } from './shared.js';

export function registerListFollowUps(server: McpServer) {
  server.registerTool(
    'list_follow_ups',
    {
      title: 'List follow-up tasks',
      description:
        'List follow-up tasks, open ones first and soonest due first. Use status "pending" with due_before ' +
        'set to the end of today to answer "what do I need to do today?" — that includes overdue tasks.',
      inputSchema: {
        lead_id: z.string().optional().describe('Only tasks for this lead.'),
        status: followUpStatusArg.optional(),
        due_before: dateTimeArg('Only tasks due at or before this moment').optional(),
        limit: z.number().int().min(1).max(100).optional().describe('Maximum results, default 30.'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    (args) =>
      runTool(async () => {
        const { items, total } = await followUpService.list({
          leadId: args.lead_id,
          status: args.status,
          dueBefore: args.due_before,
          limit: args.limit ?? 30,
        });
        const summary =
          total === 0
            ? 'No follow-up tasks matched.'
            : `Found ${total} follow-up task${total === 1 ? '' : 's'}${total > items.length ? `, showing ${items.length}` : ''}.`;
        return ok(summary, { total, follow_ups: items.map(presentFollowUp) });
      }),
  );
}
