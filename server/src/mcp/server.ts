import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerCompleteFollowUp } from './tools/complete-follow-up.js';
import { registerCreateFollowUp } from './tools/create-follow-up.js';
import { registerCreateLead } from './tools/create-lead.js';
import { registerListFollowUps } from './tools/list-follow-ups.js';
import { registerListLeads } from './tools/list-leads.js';
import { registerUpdateLead } from './tools/update-lead.js';

const INSTRUCTIONS = `FollowUpDesk stores the user's leads (people or companies they are selling to) and the follow-up tasks for each lead. Everything you save appears immediately in the user's FollowUpDesk dashboard.

Typical flow: check list_leads for an existing lead, create_lead if it is new, then create_follow_up for any next step the user mentions. Convert relative dates ("tomorrow", "next Tuesday") to absolute ISO dates before calling a tool. After saving, share the dashboard_url so the user can review or edit the record.`;

export function createMcpServer() {
  const server = new McpServer(
    { name: 'followup-desk', title: 'FollowUpDesk', version: '1.0.0' },
    { instructions: INSTRUCTIONS },
  );

  registerCreateLead(server);
  registerListLeads(server);
  registerUpdateLead(server);
  registerCreateFollowUp(server);
  registerListFollowUps(server);
  registerCompleteFollowUp(server);

  return server;
}
