import clsx from 'clsx';
import { CircleCheckBig, ListChecks } from 'lucide-react';
import { useState } from 'react';
import { FollowUpItem } from '../components/FollowUpItem';
import { EmptyState, ErrorState, PageHeader, Skeleton } from '../components/ui';
import { dueTone } from '../lib/format';
import { useFollowUps } from '../lib/queries';
import type { FollowUp } from '../lib/types';

type View = 'open' | 'completed';

const groups = [
  { key: 'overdue', title: 'Overdue', className: 'text-rose-600' },
  { key: 'today', title: 'Today', className: 'text-amber-600' },
  { key: 'upcoming', title: 'Upcoming', className: 'text-slate-500' },
] as const;

function groupOf(task: FollowUp): (typeof groups)[number]['key'] {
  const tone = dueTone(task.dueAt);
  return tone === 'overdue' || tone === 'today' ? tone : 'upcoming';
}

export function FollowUpsPage() {
  const [view, setView] = useState<View>('open');
  const followUps = useFollowUps({ status: view === 'open' ? 'pending' : 'completed', limit: 200 });

  const items = followUps.data?.items ?? [];
  // Completed tasks read best most-recently-finished first; the API sorts by due date.
  const finishedAt = (task: FollowUp) => task.completedAt ?? task.dueAt;
  const completed = view === 'completed' ? [...items].sort((a, b) => finishedAt(b).localeCompare(finishedAt(a))) : [];

  return (
    <>
      <PageHeader title="Follow-ups" description="Every next step across your pipeline, soonest first." />

      <div className="mb-4 inline-flex rounded-lg bg-slate-200/60 p-1">
        {(['open', 'completed'] as const).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setView(option)}
            className={clsx(
              'rounded-md px-3 py-1.5 text-sm font-medium capitalize transition-colors',
              view === option ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900',
            )}
          >
            {option}
          </button>
        ))}
      </div>

      {followUps.isError ? (
        <ErrorState message={followUps.error.message} onRetry={() => followUps.refetch()} />
      ) : followUps.isPending ? (
        <div className="card space-y-3 p-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-12" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="card">
          {view === 'open' ? (
            <EmptyState icon={CircleCheckBig} title="You're all caught up">
              No open follow-ups. Ask Claude to “remind me to call Sam on Monday” and it'll show up here.
            </EmptyState>
          ) : (
            <EmptyState icon={ListChecks} title="Nothing completed yet" />
          )}
        </div>
      ) : view === 'completed' ? (
        <ul className="card divide-y divide-slate-100">
          {completed.map((task) => (
            <FollowUpItem key={task.id} followUp={task} showLead />
          ))}
        </ul>
      ) : (
        <div className="space-y-6">
          {groups.map((group) => {
            const tasks = items.filter((task) => groupOf(task) === group.key);
            if (tasks.length === 0) return null;
            return (
              <section key={group.key}>
                <h2 className={clsx('mb-2 text-xs font-semibold tracking-wide uppercase', group.className)}>
                  {group.title} <span className="font-normal text-slate-400">· {tasks.length}</span>
                </h2>
                <ul className="card divide-y divide-slate-100">
                  {tasks.map((task) => (
                    <FollowUpItem key={task.id} followUp={task} showLead />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
