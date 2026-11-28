import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import type { FollowUpInput, FollowUpStatus, LeadInput, LeadStatus } from './types';

/*
 * Records can change outside the browser at any moment — that's the point of
 * the Claude integration — so list views poll every few seconds while the tab
 * is visible. React Query pauses polling for hidden tabs.
 */
const LIVE = { refetchInterval: 5_000 } as const;

export const keys = {
  stats: ['stats'] as const,
  leads: (filters: object = {}) => ['leads', filters] as const,
  lead: (id: string) => ['lead', id] as const,
  followUps: (filters: object = {}) => ['follow-ups', filters] as const,
};

export function useStats() {
  return useQuery({ queryKey: keys.stats, queryFn: api.stats, ...LIVE });
}

export function useLeads(filters: { status?: LeadStatus; search?: string; limit?: number }) {
  return useQuery({
    queryKey: keys.leads(filters),
    queryFn: () => api.leads(filters),
    placeholderData: keepPreviousData,
    ...LIVE,
  });
}

export function useLead(id: string) {
  return useQuery({ queryKey: keys.lead(id), queryFn: () => api.lead(id), ...LIVE });
}

export function useFollowUps(filters: { status?: FollowUpStatus; dueBefore?: string; limit?: number }) {
  return useQuery({
    queryKey: keys.followUps(filters),
    queryFn: () => api.followUps(filters),
    placeholderData: keepPreviousData,
    ...LIVE,
  });
}

/** Leads and follow-ups show up in each other's views, so any write refreshes both. */
function useInvalidateAll() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      [['stats'], ['leads'], ['lead'], ['follow-ups']].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    );
}

export function useCreateLead() {
  const invalidate = useInvalidateAll();
  return useMutation({ mutationFn: (input: LeadInput) => api.createLead(input), onSuccess: invalidate });
}

export function useUpdateLead(id: string) {
  const invalidate = useInvalidateAll();
  return useMutation({ mutationFn: (input: Partial<LeadInput>) => api.updateLead(id, input), onSuccess: invalidate });
}

export function useCreateFollowUp(leadId: string) {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (input: FollowUpInput) => api.createFollowUp({ ...input, leadId }),
    onSuccess: invalidate,
  });
}

export function useUpdateFollowUp() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ id, ...input }: Partial<FollowUpInput> & { id: string; status?: FollowUpStatus }) =>
      api.updateFollowUp(id, input),
    onSuccess: invalidate,
  });
}
