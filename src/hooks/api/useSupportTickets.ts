import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, type ApiEnvelope, type ApiListEnvelope } from '@/lib/apiClient';
import { toast } from '@/components/ui/toast';
import { getErrorMessage } from '@/lib/errorMessage';
import type { SupportTicket, TicketMode, TicketStatus } from '@/types/admin';

export interface TicketListParams {
  status?: TicketStatus;
  priority?: string;
  assigned_to_admin_user_id?: number;
  /** Comma-separated list of TicketMode values, e.g. 'bot,awaiting_human'. */
  mode?: TicketMode[];
  page?: number;
  per_page?: number;
}

export function useSupportTickets(params: TicketListParams) {
  const search = new URLSearchParams();
  if (params.status) search.set('status', params.status);
  if (params.priority) search.set('priority', params.priority);
  if (params.assigned_to_admin_user_id !== undefined) search.set('assigned_to_admin_user_id', String(params.assigned_to_admin_user_id));
  if (params.mode && params.mode.length > 0) search.set('mode', params.mode.join(','));
  if (params.page) search.set('page', String(params.page));
  if (params.per_page) search.set('per_page', String(params.per_page));

  return useQuery({
    queryKey: ['admin-support-tickets', params],
    queryFn: () => apiClient.get<ApiListEnvelope<SupportTicket>>(`/support-tickets?${search.toString()}`),
    placeholderData: (prev) => prev,
  });
}

/**
 * Fetch-by-id, via the admin `show` endpoint (`GET support-tickets/{id}`).
 * Backs the ticket detail page's real data source — previously that page
 * relied entirely on React Router `location.state`, so a direct navigation
 * or a page refresh showed nothing.
 */
export function useSupportTicket(id: string | undefined) {
  return useQuery({
    queryKey: ['admin-support-ticket', id],
    queryFn: () => apiClient.get<ApiEnvelope<SupportTicket>>(`/support-tickets/${id}`).then((r) => r.data),
    enabled: !!id,
  });
}

function invalidateTicket(queryClient: ReturnType<typeof useQueryClient>, ticketId: string) {
  queryClient.invalidateQueries({ queryKey: ['admin-support-tickets'] });
  queryClient.invalidateQueries({ queryKey: ['admin-support-ticket', ticketId] });
}

export function useAssignTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ ticketId, adminUserId }: { ticketId: string; adminUserId?: number | null }) =>
      apiClient
        .post<ApiEnvelope<SupportTicket>>(`/support-tickets/${ticketId}/assign`, adminUserId !== undefined ? { admin_user_id: adminUserId } : {})
        .then((r) => r.data),
    onSuccess: (_, variables) => {
      invalidateTicket(queryClient, variables.ticketId);
      toast.add({ title: 'Ticket assigned', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to assign ticket', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useUpdateTicketStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ ticketId, status }: { ticketId: string; status: TicketStatus }) =>
      apiClient.patch<ApiEnvelope<SupportTicket>>(`/support-tickets/${ticketId}/status`, { status }).then((r) => r.data),
    onSuccess: (_, variables) => {
      invalidateTicket(queryClient, variables.ticketId);
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-queues'] });
      toast.add({ title: 'Ticket status updated', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to update ticket status', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useAddTicketMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ ticketId, body, attachment }: { ticketId: string; body?: string; attachment?: File }) => {
      if (attachment) {
        const formData = new FormData();
        if (body) formData.append('body', body);
        formData.append('attachment', attachment);
        return apiClient.upload<ApiEnvelope<SupportTicket>>(`/support-tickets/${ticketId}/messages`, formData).then((r) => r.data);
      }
      return apiClient.post<ApiEnvelope<SupportTicket>>(`/support-tickets/${ticketId}/messages`, { body }).then((r) => r.data);
    },
    onSuccess: (_, variables) => {
      invalidateTicket(queryClient, variables.ticketId);
      toast.add({ title: 'Reply sent', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to send reply', description: getErrorMessage(error), type: 'error' });
    },
  });
}

/** Marks the calling admin's read receipt for a ticket (clears its unread badge). */
export function useMarkTicketRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ticketId: string) => apiClient.post<ApiEnvelope<SupportTicket>>(`/support-tickets/${ticketId}/read`).then((r) => r.data),
    onSuccess: (_, ticketId) => invalidateTicket(queryClient, ticketId),
  });
}
