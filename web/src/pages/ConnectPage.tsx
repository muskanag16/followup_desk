import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { PageHeader } from '../components/ui';

function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('Could not copy — select the text and copy it manually.');
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
    >
      {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
      {copied ? 'Copied' : label}
    </button>
  );
}

function CodeLine({ value }: { value: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-1.5 pl-3">
      <code className="min-w-0 flex-1 truncate font-mono text-sm text-slate-800">{value}</code>
      <CopyButton text={value} />
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
        {n}
      </span>
      <div className="min-w-0 flex-1 pt-0.5 text-sm text-slate-700">
        <p className="font-medium text-slate-900">{title}</p>
        <div className="mt-1 space-y-2">{children}</div>
      </div>
    </li>
  );
}

const prompts = [
  'Add a new lead named Aanya Sharma from BrightLabs. Her email is aanya@example.com. She came from LinkedIn and is qualified. Add a follow-up for tomorrow titled "Schedule product demo" with a short note.',
  'I just had a call with Rohan from Northwind — he approved the budget. Move him to won and add a task to send the contract on Monday.',
  'What follow-ups do I have due today or overdue? Draft a short email for each one.',
  'Mark the "Check in about audit scope" task for Emily as done and set her status to qualified.',
];

const tools = [
  ['create_lead', 'Save a new prospect with notes, source and stage'],
  ['list_leads', 'Search the pipeline by name, company, email or stage'],
  ['update_lead', 'Change stage, notes or contact details'],
  ['create_follow_up', 'Add a dated next step to a lead'],
  ['list_follow_ups', "See what's due, overdue or done"],
  ['complete_follow_up', 'Tick off a task'],
];

export function ConnectPage() {
  const mcpUrl = `${window.location.origin}/mcp`;

  return (
    <>
      <PageHeader
        title="Connect Claude"
        description="FollowUpDesk has no AI of its own. Your Claude does the thinking and writing, then saves the results here through MCP."
      />

      <div className="grid items-start gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <section className="card p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-slate-900">Your MCP server URL</h2>
            <p className="mt-1 mb-3 text-sm text-slate-500">Streamable HTTP transport. No sign-in needed for this demo workspace.</p>
            <CodeLine value={mcpUrl} />
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="mb-4 text-sm font-semibold text-slate-900">Claude.ai or Claude Desktop</h2>
            <ol className="space-y-4">
              <Step n={1} title="Open Settings → Connectors">
                <p>Scroll to the bottom and choose <strong>Add custom connector</strong>.</p>
              </Step>
              <Step n={2} title="Add FollowUpDesk">
                <p>
                  Name it <strong>FollowUpDesk</strong> and paste the URL above. Leave the advanced OAuth settings empty, then click
                  Add.
                </p>
              </Step>
              <Step n={3} title="Turn it on in a chat">
                <p>
                  In a new conversation, open the tools menu (the sliders icon), make sure FollowUpDesk is enabled, and ask Claude
                  to add a lead. Approve the tool call when Claude asks.
                </p>
              </Step>
            </ol>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-slate-900">Claude Code</h2>
            <p className="mt-1 mb-3 text-sm text-slate-500">Run this in a terminal, then start Claude Code.</p>
            <CodeLine value={`claude mcp add --transport http followup-desk ${mcpUrl}`} />
          </section>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <section className="card p-5">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">Try asking Claude</h2>
            <ul className="space-y-3">
              {prompts.map((prompt) => (
                <li key={prompt} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-sm text-slate-700">“{prompt}”</p>
                  <div className="mt-2 flex justify-end">
                    <CopyButton text={prompt} />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="card p-5">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">What Claude can do here</h2>
            <dl className="space-y-2.5">
              {tools.map(([name, description]) => (
                <div key={name}>
                  <dt className="font-mono text-xs font-medium text-indigo-700">{name}</dt>
                  <dd className="text-sm text-slate-600">{description}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
              There are no delete tools. Claude can add and update records but can't remove anything.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
