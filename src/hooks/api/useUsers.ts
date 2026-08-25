import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, type ApiEnvelope, type ApiListEnvelope } from '@/lib/apiClient';
import { toast } from '@/components/ui/toast';
import { getErrorMessage } from '@/lib/errorMessage';
import type { AdminUserDetail, AdminUserActionResult } from '@/types/admin';

export function useUsers(params: { query?: string; page?: number; per_page?: number }) {
  const search = new URLSearchParams();
  if (params.query) search.set('query', params.query);
  if (params.page) search.set('page', String(params.page));
  if (params.per_page) search.set('per_page', String(params.per_page));

  return useQuery({
    queryKey: ['admin-users', params],
    queryFn: () => apiClient.get<ApiListEnvelope<AdminUserDetail>>(`/users?${search.toString()}`),
    placeholderData: (prev) => prev,
  });
}

export function useUser(uuid: string | undefined) {
  return useQuery({
    queryKey: ['admin-user', uuid],
    queryFn: async () => (await apiClient.get<ApiEnvelope<AdminUserDetail>>(`/users/${uuid}`)).data,
    enabled: !!uuid,
  });
}

export function useSuspendUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (uuid: string) =>
      apiClient.post<ApiEnvelope<AdminUserActionResult>>(`/users/${uuid}/suspend`).then((r) => r.data),
    onSuccess: (_, uuid) => {
      queryClient.invalidateQueries({ queryKey: ['admin-user', uuid] });
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.add({ title: 'User suspended', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to suspend user', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useUnsuspendUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (uuid: string) =>
      apiClient.post<ApiEnvelope<AdminUserActionResult>>(`/users/${uuid}/unsuspend`).then((r) => r.data),
    onSuccess: (_, uuid) => {
      queryClient.invalidateQueries({ queryKey: ['admin-user', uuid] });
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.add({ title: 'User unsuspended', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to unsuspend user', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useUpdateBillingMode() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ uuid, billing_mode }: { uuid: string; billing_mode: 'wallet' | 'invoice' }) =>
      apiClient
        .patch<ApiEnvelope<AdminUserActionResult>>(`/users/${uuid}/billing-mode`, { billing_mode })
        .then((r) => r.data),
    onSuccess: (_, { uuid }) => {
      queryClient.invalidateQueries({ queryKey: ['admin-user', uuid] });
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.add({ title: 'Billing mode updated', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to update billing mode', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useUpdateCreditLimit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ uuid, credit_limit_cents }: { uuid: string; credit_limit_cents: number }) =>
      apiClient
        .patch<ApiEnvelope<AdminUserDetail>>(`/users/${uuid}/credit-limit`, { credit_limit_cents })
        .then((r) => r.data),
    onSuccess: (_, { uuid }) => {
      queryClient.invalidateQueries({ queryKey: ['admin-user', uuid] });
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.add({ title: 'Credit limit updated', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to update credit limit', description: getErrorMessage(error), type: 'error' });
    },
  });
}
