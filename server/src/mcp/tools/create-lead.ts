import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { DuplicateLeadError, leadService } from '../../services/lead.service.js';
import { presentLead } from '../present.js';
import { ok, runTool } from '../respond.js';
import { dateTimeArg, leadStatusArg } from './shared.js';

export function registerCreateLead(server: McpServer) {
  server.registerTool(
    'create_lead',
    {
      title: 'Create lead',
      description:
        'Save a new prospect or client in FollowUpDesk. Use this when the user mentions a person or company ' +
        'they want to track. If unsure whether the lead already exists, call list_leads first. ' +
        'If a lead with the same email exists, the existing record is returned instead of creating a duplicate.',
      inputSchema: {
        name: z.string().describe("The contact person's full name."),
        company: z.string().optional().describe('Company or organisation name.'),
        email: z.string().optional().describe('Email address.'),
        source: z.string().optional().describe('Where the lead came from, e.g. LinkedIn, Referral, Website.'),
        notes: z
          .string()
          .optional()
          .describe('Context worth remembering: needs, budget, last conversation. Write it in clear prose.'),
        status: leadStatusArg.optional().describe('Pipeline stage. Defaults to "new".'),
        next_follow_up_at: dateTimeArg('When the user should next reach out').optional(),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    (args) =>
      runTool(async () => {
        try {
          const lead = await leadService.create(
            {
              name: args.name,
              company: args.company,
              email: args.email,
              source: args.source,
              notes: args.notes,
              status: args.status,
              nextFollowUpAt: args.next_follow_up_at,
            },
            'claude',
          );
          return ok(`Lead "${lead.name}" was saved to FollowUpDesk.`, { persisted: true, lead: presentLead(lead) });
        } catch (error) {
          if (!(error instanceof DuplicateLeadError)) throw error;
          return ok(
            `A lead with this email already exists, so no duplicate was created. ` +
              `Use update_lead with id ${error.existing.id} if details should change.`,
            { persisted: false, already_existed: true, lead: presentLead(error.existing) },
          );
        }
      }),
  );
}
