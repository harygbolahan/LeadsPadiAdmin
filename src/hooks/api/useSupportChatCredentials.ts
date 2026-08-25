import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, type ApiEnvelope } from '@/lib/apiClient';
import { toast } from '@/components/ui/toast';
import { getErrorMessage } from '@/lib/errorMessage';
import type { SupportChatCredentials, UpdateSupportChatCredentialsPayload } from '@/types/admin';

// ---- Support Chat Credentials (settings.manage) ----
//
// Singleton resource (no id/uuid) holding the Pusher + support-bot LLM keys
// that used to require a `.env` edit and a deploy to rotate. Same
// write-once/never-echoed-back shape as useIntegrationConnection.

export function useSupportChatCredentials() {
  return useQuery({
    queryKey: ['admin-support-chat-credentials'],
    queryFn: async () =>
      (await apiClient.get<ApiEnvelope<SupportChatCredentials>>('/support-chat-credentials')).data,
  });
}

export function useUpdateSupportChatCredentials() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateSupportChatCredentialsPayload) =>
      apiClient.patch<ApiEnvelope<SupportChatCredentials>>('/support-chat-credentials', payload).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-support-chat-credentials'] });
      toast.add({ title: 'Support chat credentials updated', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to update support chat credentials', description: getErrorMessage(error), type: 'error' });
    },
  });
}
