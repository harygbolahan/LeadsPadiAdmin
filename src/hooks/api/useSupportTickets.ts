import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, type ApiEnvelope, type ApiListEnvelope } from '@/lib/apiClient';
import type { SupportTicket, TicketStatus } from '@/types/admin';

export interface TicketListParams {
  status?: TicketStatus;
  priority?: string;
  assigned_to_admin_user_id?: number;
  page?: number;
  per_page?: number;
}

export function useSupportTickets(params: TicketListParams) {
  const search = new URLSearchParams();
  if (params.status) search.set('status', params.status);
  if (params.priority) search.set('priority', params.priority);
  if (params.assigned_to_admin_user_id !== undefined) search.set('assigned_to_admin_user_id', String(params.assigned_to_admin_user_id));
  if (params.page) search.set('page', String(params.page));
  if (params.per_page) search.set('per_page', String(params.per_page));

  return useQuery({
    queryKey: ['admin-support-tickets', params],
    queryFn: () => apiClient.get<ApiListEnvelope<SupportTicket>>(`/support-tickets?${search.toString()}`),
    placeholderData: (prev) => prev,
  });
}

export function useAssignTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ ticketId, adminUserId }: { ticketId: string; adminUserId?: number }) =>
      apiClient
        .post<ApiEnvelope<SupportTicket>>(`/support-tickets/${ticketId}/assign`, adminUserId !== undefined ? { admin_user_id: adminUserId } : {})
        .then((r) => r.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-support-tickets'] }),
  });
}

export function useUpdateTicketStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ ticketId, status }: { ticketId: string; status: TicketStatus }) =>
      apiClient.patch<ApiEnvelope<SupportTicket>>(`/support-tickets/${ticketId}/status`, { status }).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-support-tickets'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-queues'] });
    },
  });
}

export function useAddTicketMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ ticketId, body }: { ticketId: string; body: string }) =>
      apiClient.post<ApiEnvelope<SupportTicket>>(`/support-tickets/${ticketId}/messages`, { body }).then((r) => r.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-support-tickets'] }),
  });
}
