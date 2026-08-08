import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, type ApiEnvelope, type ApiListEnvelope } from '@/lib/apiClient';
import type { Organization, OrganizationResource } from '@/types/admin';

export function useOrganizations(params: { query?: string; page?: number; per_page?: number }) {
  const search = new URLSearchParams();
  if (params.query) search.set('query', params.query);
  if (params.page) search.set('page', String(params.page));
  if (params.per_page) search.set('per_page', String(params.per_page));

  return useQuery({
    queryKey: ['admin-organizations', params],
    queryFn: () => apiClient.get<ApiListEnvelope<Organization>>(`/organizations?${search.toString()}`),
    placeholderData: (prev) => prev,
  });
}

export function useOrganization(uuid: string | undefined) {
  return useQuery({
    queryKey: ['admin-organization', uuid],
    queryFn: async () => (await apiClient.get<ApiEnvelope<Organization>>(`/organizations/${uuid}`)).data,
    enabled: !!uuid,
  });
}

export function useSuspendOrganization() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (uuid: string) =>
      apiClient.post<ApiEnvelope<OrganizationResource>>(`/organizations/${uuid}/suspend`).then((r) => r.data),
    onSuccess: (_, uuid) => {
      queryClient.invalidateQueries({ queryKey: ['admin-organization', uuid] });
      queryClient.invalidateQueries({ queryKey: ['admin-organizations'] });
    },
  });
}

export function useUnsuspendOrganization() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (uuid: string) =>
      apiClient.post<ApiEnvelope<OrganizationResource>>(`/organizations/${uuid}/unsuspend`).then((r) => r.data),
    onSuccess: (_, uuid) => {
      queryClient.invalidateQueries({ queryKey: ['admin-organization', uuid] });
      queryClient.invalidateQueries({ queryKey: ['admin-organizations'] });
    },
  });
}

export function useUpdateBillingMode() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ uuid, billing_mode }: { uuid: string; billing_mode: 'wallet' | 'invoice' }) =>
      apiClient
        .patch<ApiEnvelope<OrganizationResource>>(`/organizations/${uuid}/billing-mode`, { billing_mode })
        .then((r) => r.data),
    onSuccess: (_, { uuid }) => {
      queryClient.invalidateQueries({ queryKey: ['admin-organization', uuid] });
      queryClient.invalidateQueries({ queryKey: ['admin-organizations'] });
    },
  });
}

export function useUpdateCreditLimit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ uuid, credit_limit_cents }: { uuid: string; credit_limit_cents: number }) =>
      apiClient
        .patch<ApiEnvelope<Organization>>(`/organizations/${uuid}/credit-limit`, { credit_limit_cents })
        .then((r) => r.data),
    onSuccess: (_, { uuid }) => {
      queryClient.invalidateQueries({ queryKey: ['admin-organization', uuid] });
      queryClient.invalidateQueries({ queryKey: ['admin-organizations'] });
    },
  });
}
