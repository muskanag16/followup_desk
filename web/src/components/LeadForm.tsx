import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ApiError } from '../lib/api';
import { fromDateTimeInput, toDateTimeInput } from '../lib/format';
import { LEAD_STATUSES, type Lead, type LeadInput } from '../lib/types';
import { statusLabels } from './badges';
import { Button, Field } from './ui';

interface FormValues {
  name: string;
  company: string;
  email: string;
  source: string;
  notes: string;
  status: LeadInput['status'];
  nextFollowUpAt: string;
}

type Errors = Partial<Record<keyof FormValues, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function toValues(lead?: Lead): FormValues {
  return {
    name: lead?.name ?? '',
    company: lead?.company ?? '',
    email: lead?.email ?? '',
    source: lead?.source ?? '',
    notes: lead?.notes ?? '',
    status: lead?.status ?? 'new',
    nextFollowUpAt: toDateTimeInput(lead?.nextFollowUpAt ?? null),
  };
}

function toInput(values: FormValues): LeadInput {
  const text = (value: string) => value.trim() || null;
  return {
    name: values.name.trim(),
    company: text(values.company),
    email: text(values.email),
    source: text(values.source),
    notes: text(values.notes),
    status: values.status,
    nextFollowUpAt: fromDateTimeInput(values.nextFollowUpAt),
  };
}

function validate(values: FormValues): Errors {
  const errors: Errors = {};
  if (!values.name.trim()) errors.name = 'Name is required';
  else if (values.name.trim().length > 120) errors.name = 'Keep it under 120 characters';
  if (values.email.trim() && !EMAIL_PATTERN.test(values.email.trim())) errors.email = 'Enter a valid email address';
  if (values.notes.length > 5000) errors.notes = 'Notes are limited to 5,000 characters';
  return errors;
}

interface LeadFormProps {
  /** Existing lead when editing; omitted when creating. */
  lead?: Lead;
  submitLabel: string;
  onSubmit: (input: LeadInput) => Promise<unknown>;
  onCancel?: () => void;
}

export function LeadForm({ lead, submitLabel, onSubmit, onCancel }: LeadFormProps) {
  const initial = useMemo(() => toValues(lead), [lead]);
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isEditing = Boolean(lead);
  const dirty = JSON.stringify(values) !== JSON.stringify(initial);

  // When the lead changes elsewhere (e.g. Claude updated it) and the user
  // hasn't started editing, show the fresh data instead of stale values.
  useEffect(() => {
    if (!dirty) setValues(initial);
  }, [initial]); // eslint-disable-line react-hooks/exhaustive-deps -- `dirty` is read, not tracked

  function set<K extends keyof FormValues>(field: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    setFormError(null);
    try {
      await onSubmit(toInput(values));
    } catch (error) {
      // Field errors go next to the field; anything else is shown above the buttons
      // (toasts can end up hidden behind a modal backdrop).
      const fields = error instanceof ApiError ? error.fields : {};
      setErrors(fields as Errors);
      if (Object.keys(fields).length === 0) setFormError((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass = (field: keyof FormValues) => `input ${errors[field] ? 'input-invalid' : ''}`;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor="lead-name" error={errors.name} required>
          <input
            id="lead-name"
            className={inputClass('name')}
            value={values.name}
            onChange={(e) => set('name', e.target.value)}
            placeholder="Jane Cooper"
            autoFocus={!isEditing}
          />
        </Field>
        <Field label="Company" htmlFor="lead-company" error={errors.company}>
          <input
            id="lead-company"
            className={inputClass('company')}
            value={values.company}
            onChange={(e) => set('company', e.target.value)}
            placeholder="Acme Inc."
          />
        </Field>
        <Field label="Email" htmlFor="lead-email" error={errors.email}>
          <input
            id="lead-email"
            type="email"
            className={inputClass('email')}
            value={values.email}
            onChange={(e) => set('email', e.target.value)}
            placeholder="jane@acme.com"
          />
        </Field>
        <Field label="Source" htmlFor="lead-source" error={errors.source}>
          <input
            id="lead-source"
            className={inputClass('source')}
            value={values.source}
            onChange={(e) => set('source', e.target.value)}
            placeholder="LinkedIn, referral…"
            list="lead-sources"
          />
          <datalist id="lead-sources">
            {['LinkedIn', 'Referral', 'Website', 'Cold email', 'Conference', 'Twitter / X'].map((source) => (
              <option key={source} value={source} />
            ))}
          </datalist>
        </Field>
        <Field label="Status" htmlFor="lead-status">
          <select
            id="lead-status"
            className="input"
            value={values.status}
            onChange={(e) => set('status', e.target.value as FormValues['status'])}
          >
            {LEAD_STATUSES.map((status) => (
              <option key={status} value={status}>
                {statusLabels[status]}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="Next follow-up"
          htmlFor="lead-next"
          hint={isEditing ? 'Updates automatically when tasks change.' : undefined}
        >
          <input
            id="lead-next"
            type="datetime-local"
            className="input"
            value={values.nextFollowUpAt}
            onChange={(e) => set('nextFollowUpAt', e.target.value)}
          />
        </Field>
      </div>

      <Field label="Notes" htmlFor="lead-notes" error={errors.notes}>
        <textarea
          id="lead-notes"
          rows={isEditing ? 6 : 4}
          className={inputClass('notes')}
          value={values.notes}
          onChange={(e) => set('notes', e.target.value)}
          placeholder="What do they need? Budget, timeline, last conversation…"
        />
      </Field>

      {formError && (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {formError}
        </p>
      )}

      <div className="flex items-center justify-end gap-2 pt-1">
        {isEditing && dirty && (
          <Button variant="ghost" onClick={() => { setValues(initial); setErrors({}); }}>
            Discard changes
          </Button>
        )}
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={submitting} disabled={isEditing && !dirty}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
