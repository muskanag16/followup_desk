import clsx from 'clsx';
import { Plus, Search, Users } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { DueLabel, OriginBadge, StatusBadge, statusLabels } from '../components/badges';
import { LeadForm } from '../components/LeadForm';
import { Modal } from '../components/Modal';
import { Button, EmptyState, ErrorState, PageHeader, Skeleton } from '../components/ui';
import { timeAgo } from '../lib/format';
import { useCreateLead, useLeads, useStats } from '../lib/queries';
import { LEAD_STATUSES, type LeadStatus } from '../lib/types';
import { useDebouncedValue } from '../lib/useDebouncedValue';

function isLeadStatus(value: string | null): value is LeadStatus {
  return LEAD_STATUSES.includes(value as LeadStatus);
}

export function LeadsPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const rawStatus = params.get('status');
  const status = isLeadStatus(rawStatus) ? rawStatus : undefined;
  const [search, setSearch] = useState(params.get('q') ?? '');
  const debouncedSearch = useDebouncedValue(search.trim());
  const [creating, setCreating] = useState(false);

  const { data: stats } = useStats();
  const leads = useLeads({ status, search: debouncedSearch || undefined, limit: 100 });
  const createLead = useCreateLead();

  function updateParam(key: string, value?: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  const filtered = Boolean(status || debouncedSearch);
  const tabs: { value?: LeadStatus; label: string; count?: number }[] = [
    { label: 'All', count: stats?.totalLeads },
    ...LEAD_STATUSES.map((value) => ({ value, label: statusLabels[value], count: stats?.leadsByStatus[value] })),
  ];

  return (
    <>
      <PageHeader
        title="Leads"
        description="Everyone you're talking to, most recently updated first."
        actions={
          <Button icon={Plus} onClick={() => setCreating(true)}>
            New lead
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="-mx-1 flex gap-1 overflow-x-auto px-1">
          {tabs.map((tab) => (
            <button
              key={tab.label}
              type="button"
              onClick={() => updateParam('status', tab.value)}
              className={clsx(
                'flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                status === tab.value ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-200/60',
              )}
            >
              {tab.label}
              {tab.count !== undefined && (
                <span className={clsx('text-xs', status === tab.value ? 'text-slate-300' : 'text-slate-400')}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="relative md:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            className="input pl-9"
            placeholder="Search name, company or email"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              updateParam('q', event.target.value.trim() || undefined);
            }}
            aria-label="Search leads"
          />
        </div>
      </div>

      {leads.isError ? (
        <ErrorState message={leads.error.message} onRetry={() => leads.refetch()} />
      ) : (
        <div className="card overflow-hidden">
          {leads.isPending ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 5 }, (_, i) => (
                <Skeleton key={i} className="h-10" />
              ))}
            </div>
          ) : leads.data.items.length === 0 ? (
            filtered ? (
              <EmptyState icon={Search} title="No leads match">
                Try a different search or status.
              </EmptyState>
            ) : (
              <EmptyState
                icon={Users}
                title="No leads yet"
                action={
                  <Button icon={Plus} onClick={() => setCreating(true)}>
                    Add your first lead
                  </Button>
                }
              >
                Add one here, or ask Claude: “Add Priya from Acme as a new lead, she wants a quote by Friday.”
              </EmptyState>
            )
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Lead</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="hidden px-4 py-2.5 font-medium md:table-cell">Next follow-up</th>
                  <th className="hidden px-4 py-2.5 font-medium lg:table-cell">Source</th>
                  <th className="hidden px-4 py-2.5 text-right font-medium sm:table-cell">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leads.data.items.map((lead) => (
                  <tr
                    key={lead.id}
                    onClick={() => navigate(`/leads/${lead.id}`)}
                    className="cursor-pointer transition-colors hover:bg-slate-50"
                  >
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {/* The row is clickable for mouse users; the link keeps it keyboard-reachable. */}
                        <Link
                          to={`/leads/${lead.id}`}
                          onClick={(event) => event.stopPropagation()}
                          className="font-medium text-slate-900 hover:text-indigo-600"
                        >
                          {lead.name}
                        </Link>
                        <OriginBadge origin={lead.origin} />
                      </div>
                      <p className="text-xs text-slate-500">
                        {[lead.company, lead.email].filter(Boolean).join(' · ') || '—'}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={lead.status} />
                    </td>
                    <td className="hidden px-4 py-3 md:table-cell">
                      {lead.nextFollowUpAt ? (
                        <DueLabel iso={lead.nextFollowUpAt} />
                      ) : (
                        <span className="text-xs text-slate-400">Not scheduled</span>
                      )}
                      {!!lead._count?.followUps && (
                        <p className="text-xs text-slate-400">
                          {lead._count.followUps} open task{lead._count.followUps === 1 ? '' : 's'}
                        </p>
                      )}
                    </td>
                    <td className="hidden px-4 py-3 text-slate-600 lg:table-cell">{lead.source ?? '—'}</td>
                    <td className="hidden px-4 py-3 text-right text-xs text-slate-500 sm:table-cell">
                      {timeAgo(lead.updatedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {leads.data && leads.data.total > leads.data.items.length && (
        <p className="mt-3 text-center text-xs text-slate-500">
          Showing {leads.data.items.length} of {leads.data.total}. Narrow it down with search.
        </p>
      )}

      <Modal open={creating} title="New lead" onClose={() => setCreating(false)}>
        <LeadForm
          submitLabel="Create lead"
          onCancel={() => setCreating(false)}
          onSubmit={(input) =>
            createLead.mutateAsync(input).then((lead) => {
              toast.success(`${lead.name} added`);
              setCreating(false);
              navigate(`/leads/${lead.id}`);
            })
          }
        />
      </Modal>
    </>
  );
}
