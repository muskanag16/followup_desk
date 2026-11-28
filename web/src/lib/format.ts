const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const dateFormat = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

function startOfDay(date: Date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

/** Whole calendar days between today and the given date (negative = past). */
function calendarDaysFromToday(date: Date) {
  return Math.round((startOfDay(date).getTime() - startOfDay(new Date()).getTime()) / DAY);
}

export function endOfToday(): string {
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  return end.toISOString();
}

export function formatDateTime(iso: string) {
  const date = new Date(iso);
  return `${dateFormat.format(date)} · ${timeFormat.format(date)}`;
}

export function formatDate(iso: string) {
  return dateFormat.format(new Date(iso));
}

export type DueTone = 'overdue' | 'today' | 'soon' | 'later' | 'done';

export function dueTone(iso: string, completed = false): DueTone {
  if (completed) return 'done';
  const date = new Date(iso);
  if (date.getTime() < Date.now()) return 'overdue';
  const days = calendarDaysFromToday(date);
  if (days === 0) return 'today';
  return days <= 3 ? 'soon' : 'later';
}

/** "Today, 3:00 PM", "Tomorrow", "Overdue · 2 days", "Fri, 5 Dec". */
export function describeDue(iso: string) {
  const date = new Date(iso);
  const days = calendarDaysFromToday(date);

  if (date.getTime() < Date.now()) {
    if (days === 0) return `Overdue · today ${timeFormat.format(date)}`;
    return `Overdue · ${-days} day${days === -1 ? '' : 's'}`;
  }
  if (days === 0) return `Today, ${timeFormat.format(date)}`;
  if (days === 1) return `Tomorrow, ${timeFormat.format(date)}`;
  if (days < 7) return `${dateFormat.format(date)}, ${timeFormat.format(date)}`;
  return dateFormat.format(date);
}

export function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < MINUTE) return 'just now';
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)} min ago`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)} h ago`;
  const days = Math.floor(diff / DAY);
  return days < 30 ? `${days} day${days === 1 ? '' : 's'} ago` : formatDate(iso);
}

/** ISO string -> value for <input type="datetime-local"> in the user's timezone. */
export function toDateTimeInput(iso: string | null) {
  if (!iso) return '';
  const date = new Date(iso);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * MINUTE);
  return local.toISOString().slice(0, 16);
}

/** <input type="datetime-local"> value (local time) -> ISO string, or null when empty. */
export function fromDateTimeInput(value: string) {
  return value ? new Date(value).toISOString() : null;
}

/** A sensible default due time: tomorrow at 10:00 local. */
export function defaultDueInput() {
  const date = new Date(Date.now() + DAY);
  date.setHours(10, 0, 0, 0);
  return toDateTimeInput(date.toISOString());
}
