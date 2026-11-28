import clsx from 'clsx';
import { Sparkles } from 'lucide-react';
import { describeDue, dueTone, type DueTone } from '../lib/format';
import type { LeadStatus, RecordOrigin } from '../lib/types';

export const statusLabels: Record<LeadStatus, string> = {
  new: 'New',
  contacted: 'Contacted',
  qualified: 'Qualified',
  won: 'Won',
  lost: 'Lost',
};

const statusStyles: Record<LeadStatus, string> = {
  new: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  contacted: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  qualified: 'bg-violet-50 text-violet-700 ring-violet-600/20',
  won: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  lost: 'bg-slate-100 text-slate-600 ring-slate-500/20',
};

export function StatusBadge({ status }: { status: LeadStatus }) {
  return (
    <span
      className={clsx(
        'inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset',
        statusStyles[status],
      )}
    >
      {statusLabels[status]}
    </span>
  );
}

/** Marks records that arrived through the Claude connector. */
export function OriginBadge({ origin }: { origin: RecordOrigin }) {
  if (origin !== 'claude') return null;
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-orange-50 whitespace-nowrap px-2 py-0.5 text-xs font-medium text-orange-700 ring-1 ring-orange-600/20 ring-inset"
      title="Created by Claude through the MCP connector"
    >
      <Sparkles className="size-3" />
      via Claude
    </span>
  );
}

const dueStyles: Record<DueTone, string> = {
  overdue: 'text-rose-600',
  today: 'text-amber-600',
  soon: 'text-slate-700',
  later: 'text-slate-500',
  done: 'text-slate-400 line-through',
};

export function DueLabel({ iso, completed = false, className }: { iso: string; completed?: boolean; className?: string }) {
  return (
    <time dateTime={iso} className={clsx('text-xs font-medium', dueStyles[dueTone(iso, completed)], className)}>
      {describeDue(iso)}
    </time>
  );
}
