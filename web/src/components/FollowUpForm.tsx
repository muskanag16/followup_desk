import { useState, type FormEvent } from 'react';
import { ApiError } from '../lib/api';
import { defaultDueInput, fromDateTimeInput, toDateTimeInput } from '../lib/format';
import type { FollowUp, FollowUpInput } from '../lib/types';
import { Button, Field } from './ui';

type Errors = Partial<Record<keyof FollowUpInput, string>>;

interface FollowUpFormProps {
  followUp?: FollowUp;
  submitLabel: string;
  onSubmit: (input: FollowUpInput) => Promise<unknown>;
  onCancel?: () => void;
  compact?: boolean;
}

export function FollowUpForm({ followUp, submitLabel, onSubmit, onCancel, compact = false }: FollowUpFormProps) {
  const [title, setTitle] = useState(followUp?.title ?? '');
  const [description, setDescription] = useState(followUp?.description ?? '');
  const [dueAt, setDueAt] = useState(followUp ? toDateTimeInput(followUp.dueAt) : defaultDueInput());
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const found: Errors = {};
    if (!title.trim()) found.title = 'Give the task a title';
    else if (title.trim().length > 160) found.title = 'Keep it under 160 characters';
    if (!dueAt) found.dueAt = 'Pick a due date';
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    setFormError(null);
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim() || null,
        dueAt: fromDateTimeInput(dueAt)!,
      });
      if (!followUp) {
        setTitle('');
        setDescription('');
        setDueAt(defaultDueInput());
      }
    } catch (error) {
      const fields = error instanceof ApiError ? error.fields : {};
      setErrors(fields as Errors);
      if (Object.keys(fields).length === 0) setFormError((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  const idPrefix = followUp ? `fu-${followUp.id}` : 'fu-new';

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3">
      <Field label="Task" htmlFor={`${idPrefix}-title`} error={errors.title} required>
        <input
          id={`${idPrefix}-title`}
          className={`input ${errors.title ? 'input-invalid' : ''}`}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Send proposal, book a call…"
        />
      </Field>
      <Field label="Due" htmlFor={`${idPrefix}-due`} error={errors.dueAt} required>
        <input
          id={`${idPrefix}-due`}
          type="datetime-local"
          className={`input ${errors.dueAt ? 'input-invalid' : ''}`}
          value={dueAt}
          onChange={(e) => setDueAt(e.target.value)}
        />
      </Field>
      <Field label="Details" htmlFor={`${idPrefix}-desc`} error={errors.description}>
        <textarea
          id={`${idPrefix}-desc`}
          rows={compact ? 2 : 3}
          className="input"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Talking points, links, context"
        />
      </Field>
      {formError && (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {formError}
        </p>
      )}
      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={submitting} size={compact ? 'sm' : 'md'}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
