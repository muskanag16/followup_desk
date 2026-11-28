import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { leadService } from '../../services/lead.service.js';
import { presentLead } from '../present.js';
import { ok, runTool } from '../respond.js';
import { leadStatusArg } from './shared.js';

export function registerListLeads(server: McpServer) {
  server.registerTool(
    'list_leads',
    {
      title: 'List leads',
      description:
        'Find leads in FollowUpDesk, most recently updated first. Use it to look up a lead id before ' +
        'updating a lead or adding a follow-up, or to review the pipeline.',
      inputSchema: {
        search: z.string().optional().describe('Matches name, company or email (case-insensitive, partial).'),
        status: leadStatusArg.optional().describe('Only return leads in this stage.'),
        limit: z.number().int().min(1).max(50).optional().describe('Maximum results, default 20, max 50.'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    (args) =>
      runTool(async () => {
        const { items, total } = await leadService.list({
          search: args.search,
          status: args.status,
          limit: args.limit ?? 20,
        });
        const summary =
          total === 0
            ? 'No leads matched.'
            : `Found ${total} lead${total === 1 ? '' : 's'}${total > items.length ? `, showing ${items.length}` : ''}.`;
        return ok(summary, { total, leads: items.map(presentLead) });
      }),
  );
}
