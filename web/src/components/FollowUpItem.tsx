import clsx from 'clsx';
import { Check, Pencil } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useUpdateFollowUp } from '../lib/queries';
import type { FollowUp } from '../lib/types';
import { DueLabel, OriginBadge } from './badges';
import { FollowUpForm } from './FollowUpForm';
import { Modal } from './Modal';

interface FollowUpItemProps {
  followUp: FollowUp;
  /** Show which lead the task belongs to (hidden on the lead's own page). */
  showLead?: boolean;
}

export function FollowUpItem({ followUp, showLead = false }: FollowUpItemProps) {
  const [editing, setEditing] = useState(false);
  const update = useUpdateFollowUp();
  const done = followUp.status === 'completed';

  function toggle() {
    const status = done ? 'pending' : 'completed';
    update.mutate(
      { id: followUp.id, status },
      {
        onSuccess: () => toast.success(done ? 'Task reopened' : `Done: ${followUp.title}`),
        onError: (error) => toast.error(error.message),
      },
    );
  }

  return (
    <li className="group flex gap-3 px-4 py-3">
      <button
        type="button"
        onClick={toggle}
        disabled={update.isPending}
        aria-label={done ? `Reopen "${followUp.title}"` : `Mark "${followUp.title}" as done`}
        className={clsx(
          'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors disabled:opacity-50',
          done
            ? 'border-emerald-500 bg-emerald-500 text-white hover:bg-emerald-600'
            : 'border-slate-300 text-transparent hover:border-emerald-500 hover:text-emerald-500',
        )}
      >
        <Check className="size-3.5" strokeWidth={3} />
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className={clsx('text-sm font-medium', done ? 'text-slate-400 line-through' : 'text-slate-900')}>
            {followUp.title}
          </p>
          <OriginBadge origin={followUp.origin} />
        </div>
        {followUp.description && (
          <p className={clsx('mt-0.5 text-sm whitespace-pre-line', done ? 'text-slate-400' : 'text-slate-600')}>
            {followUp.description}
          </p>
        )}
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          <DueLabel iso={followUp.dueAt} completed={done} />
          {showLead && followUp.lead && (
            <Link to={`/leads/${followUp.lead.id}`} className="text-xs text-indigo-600 hover:underline">
              {followUp.lead.name}
              {followUp.lead.company && <span className="text-slate-400"> · {followUp.lead.company}</span>}
            </Link>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setEditing(true)}
        className="self-start rounded-md p-1.5 text-slate-400 opacity-100 hover:bg-slate-100 hover:text-slate-700 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
        aria-label={`Edit "${followUp.title}"`}
      >
        <Pencil className="size-4" />
      </button>

      <Modal open={editing} title="Edit follow-up" onClose={() => setEditing(false)}>
        <FollowUpForm
          followUp={followUp}
          submitLabel="Save task"
          onCancel={() => setEditing(false)}
          onSubmit={(input) =>
            update.mutateAsync({ id: followUp.id, ...input }).then(() => {
              toast.success('Task updated');
              setEditing(false);
            })
          }
        />
      </Modal>
    </li>
  );
}
