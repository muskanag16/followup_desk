import clsx from 'clsx';
import { AlertTriangle, ArrowRight, CircleCheckBig, ListChecks, Plug, Trophy, Users, type LucideIcon } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { OriginBadge, StatusBadge } from '../components/badges';
import { FollowUpItem } from '../components/FollowUpItem';
import { EmptyState, PageHeader, Skeleton } from '../components/ui';
import { endOfToday, timeAgo } from '../lib/format';
import { useFollowUps, useLeads, useStats } from '../lib/queries';

function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'default',
  to,
}: {
  label: string;
  value?: number;
  icon: LucideIcon;
  tone?: 'default' | 'danger' | 'success';
  to: string;
}) {
  return (
    <Link to={to} className="card group p-4 transition-shadow hover:shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-500">{label}</span>
        <Icon
          className={clsx(
            'size-4',
            tone === 'danger' && value ? 'text-rose-500' : tone === 'success' ? 'text-emerald-500' : 'text-slate-400',
          )}
        />
      </div>
      {value === undefined ? (
        <Skeleton className="mt-2 h-8 w-12" />
      ) : (
        <p className={clsx('mt-1 text-3xl font-semibold tracking-tight', tone === 'danger' && value ? 'text-rose-600' : 'text-slate-900')}>
          {value}
        </p>
      )}
    </Link>
  );
}

export function OverviewPage() {
  // Fixed for the life of the page so the query key doesn't change every render.
  const dueBefore = useMemo(() => endOfToday(), []);
  const { data: stats } = useStats();
  const dueNow = useFollowUps({ status: 'pending', dueBefore, limit: 8 });
  const recent = useLeads({ limit: 6 });

  return (
    <>
      <PageHeader title="Overview" description="What needs your attention today." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Leads" value={stats?.totalLeads} icon={Users} to="/leads" />
        <StatCard label="Open follow-ups" value={stats?.pendingFollowUps} icon={ListChecks} to="/follow-ups" />
        <StatCard label="Overdue" value={stats?.overdueFollowUps} icon={AlertTriangle} tone="danger" to="/follow-ups" />
        <StatCard label="Won" value={stats?.leadsByStatus.won} icon={Trophy} tone="success" to="/leads?status=won" />
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-5">
        <section className="card lg:col-span-3">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h2 className="text-sm font-semibold text-slate-900">Due today &amp; overdue</h2>
            <Link to="/follow-ups" className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline">
              All follow-ups <ArrowRight className="size-3" />
            </Link>
          </div>
          {dueNow.isPending ? (
            <div className="space-y-3 p-4">
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
            </div>
          ) : dueNow.data?.items.length ? (
            <ul className="divide-y divide-slate-100">
              {dueNow.data.items.map((task) => (
                <FollowUpItem key={task.id} followUp={task} showLead />
              ))}
            </ul>
          ) : (
            <EmptyState icon={CircleCheckBig} title="Nothing due today">
              You're on top of things.
            </EmptyState>
          )}
        </section>

        <div className="space-y-6 lg:col-span-2">
          <section className="card">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <h2 className="text-sm font-semibold text-slate-900">Recently updated</h2>
              <Link to="/leads" className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline">
                All leads <ArrowRight className="size-3" />
              </Link>
            </div>
            {recent.isPending ? (
              <div className="space-y-3 p-4">
                <Skeleton className="h-9" />
                <Skeleton className="h-9" />
                <Skeleton className="h-9" />
              </div>
            ) : recent.data?.items.length ? (
              <ul className="divide-y divide-slate-100">
                {recent.data.items.map((lead) => (
                  <li key={lead.id}>
                    <Link to={`/leads/${lead.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-medium text-slate-900">{lead.name}</p>
                          <OriginBadge origin={lead.origin} />
                        </div>
                        <p className="truncate text-xs text-slate-500">
                          {lead.company ?? 'No company'} · {timeAgo(lead.updatedAt)}
                        </p>
                      </div>
                      <StatusBadge status={lead.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={Users} title="No leads yet" />
            )}
          </section>

          <Link
            to="/connect"
            className="flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 transition-colors hover:bg-indigo-50"
          >
            <Plug className="mt-0.5 size-5 shrink-0 text-indigo-600" />
            <div>
              <p className="text-sm font-semibold text-indigo-900">Let Claude do the typing</p>
              <p className="mt-0.5 text-sm text-indigo-800/80">
                Connect FollowUpDesk to Claude, then just describe your calls and emails. Leads and tasks land here.
              </p>
            </div>
          </Link>
        </div>
      </div>
    </>
  );
}
