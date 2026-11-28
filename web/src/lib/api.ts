import type { FollowUp, FollowUpInput, FollowUpStatus, Lead, LeadInput, LeadStatus, LeadWithFollowUps, Page, Stats } from './types';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type Query = Record<string, string | number | undefined>;

function withQuery(path: string, query?: Query) {
  if (!query) return path;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0);
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const error = payload?.error;
    throw new ApiError(error?.message ?? `Request failed (${response.status})`, response.status, error?.fields);
  }
  return payload as T;
}

export const api = {
  stats: () => request<Stats>('GET', '/stats'),

  leads: (query: { status?: LeadStatus; search?: string; limit?: number } = {}) =>
    request<Page<Lead>>('GET', withQuery('/leads', query)),
  lead: (id: string) => request<LeadWithFollowUps>('GET', `/leads/${id}`),
  createLead: (input: LeadInput) => request<Lead>('POST', '/leads', input),
  updateLead: (id: string, input: Partial<LeadInput>) => request<Lead>('PATCH', `/leads/${id}`, input),

  followUps: (query: { leadId?: string; status?: FollowUpStatus; dueBefore?: string; limit?: number } = {}) =>
    request<Page<FollowUp>>('GET', withQuery('/follow-ups', query)),
  createFollowUp: (input: FollowUpInput & { leadId: string }) => request<FollowUp>('POST', '/follow-ups', input),
  updateFollowUp: (id: string, input: Partial<FollowUpInput> & { status?: FollowUpStatus }) =>
    request<FollowUp>('PATCH', `/follow-ups/${id}`, input),
};
