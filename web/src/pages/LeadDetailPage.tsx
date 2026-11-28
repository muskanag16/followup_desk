import { ArrowLeft, Building2, CalendarClock, ListChecks, Mail, Plus, Tag } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { OriginBadge, StatusBadge } from '../components/badges';
import { FollowUpForm } from '../components/FollowUpForm';
import { FollowUpItem } from '../components/FollowUpItem';
import { LeadForm } from '../components/LeadForm';
import { Button, EmptyState, ErrorState, Skeleton } from '../components/ui';
import { ApiError } from '../lib/api';
import { formatDateTime, timeAgo } from '../lib/format';
import { useCreateFollowUp, useLead, useUpdateLead } from '../lib/queries';

const originText = { claude: 'Added by Claude', web: 'Added in FollowUpDesk', seed: 'Sample data' } as const;

export function LeadDetailPage() {
  const { id = '' } = useParams();
  const lead = useLead(id);
  const updateLead = useUpdateLead(id);
  const createFollowUp = useCreateFollowUp(id);
  const [addingTask, setAddingTask] = useState(false);

  const backLink = (
    <Link to="/leads" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
      <ArrowLeft className="size-4" /> All leads
    </Link>
  );

  if (lead.isPending) {
    return (
      <>
        {backLink}
        <Skeleton className="mb-2 h-8 w-64" />
        <Skeleton className="mb-8 h-4 w-80" />
        <div className="grid gap-6 lg:grid-cols-5">
          <Skeleton className="h-96 lg:col-span-3" />
          <Skeleton className="h-64 lg:col-span-2" />
        </div>
      </>
    );
  }

  if (lead.isError) {
    const notFound = lead.error instanceof ApiError && (lead.error.status === 404 || lead.error.status === 400);
    return (
      <>
        {backLink}
        {notFound ? (
          <div className="card">
            <EmptyState icon={ListChecks} title="Lead not found">
              It may have been removed, or the link is incomplete.
            </EmptyState>
          </div>
        ) : (
          <ErrorState message={lead.error.message} onRetry={() => lead.refetch()} />
        )}
      </>
    );
  }

  const data = lead.data;
  const openTasks = data.followUps.filter((task) => task.status === 'pending');
  const doneTasks = data.followUps.filter((task) => task.status === 'completed');

  return (
    <>
      {backLink}

      <div className="mb-8">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{data.name}</h1>
          <StatusBadge status={data.status} />
          <OriginBadge origin={data.origin} />
        </div>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-500">
          {data.company && (
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="size-4" /> {data.company}
            </span>
          )}
          {data.email && (
            <a href={`mailto:${data.email}`} className="inline-flex items-center gap-1.5 hover:text-indigo-600">
              <Mail className="size-4" /> {data.email}
            </a>
          )}
          {data.source && (
            <span className="inline-flex items-center gap-1.5">
              <Tag className="size-4" /> {data.source}
            </span>
          )}
          {data.nextFollowUpAt && (
            <span className="inline-flex items-center gap-1.5">
              <CalendarClock className="size-4" /> Next: {formatDateTime(data.nextFollowUpAt)}
            </span>
          )}
        </div>
        <p className="mt-2 text-xs text-slate-400">
          {originText[data.origin]} {timeAgo(data.createdAt)} · Last updated {timeAgo(data.updatedAt)}
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-5">
        <section className="card p-5 sm:p-6 lg:col-span-3">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Details</h2>
          <LeadForm
            lead={data}
            submitLabel="Save changes"
            onSubmit={(input) =>
              updateLead.mutateAsync(input).then(() => {
                toast.success('Lead saved');
              })
            }
          />
        </section>

        <section className="card lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Follow-ups
              {openTasks.length > 0 && <span className="ml-1.5 font-normal text-slate-400">{openTasks.length} open</span>}
            </h2>
            {!addingTask && (
              <Button size="sm" variant="secondary" icon={Plus} onClick={() => setAddingTask(true)}>
                Add task
              </Button>
            )}
          </div>

          {addingTask && (
            <div className="border-b border-slate-100 bg-slate-50/60 p-4">
              <FollowUpForm
                compact
                submitLabel="Add task"
                onCancel={() => setAddingTask(false)}
                onSubmit={(input) =>
                  createFollowUp.mutateAsync(input).then(() => {
                    toast.success('Follow-up added');
                    setAddingTask(false);
                  })
                }
              />
            </div>
          )}

          {data.followUps.length === 0 && !addingTask ? (
            <EmptyState icon={ListChecks} title="No follow-ups yet">
              Plan the next step so this lead doesn't go cold.
            </EmptyState>
          ) : (
            <ul className="divide-y divide-slate-100">
              {openTasks.map((task) => (
                <FollowUpItem key={task.id} followUp={task} />
              ))}
              {doneTasks.length > 0 && (
                <li className="bg-slate-50/60 px-4 py-2 text-xs font-medium tracking-wide text-slate-400 uppercase">
                  Completed
                </li>
              )}
              {doneTasks.map((task) => (
                <FollowUpItem key={task.id} followUp={task} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
