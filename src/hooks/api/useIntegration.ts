import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, type ApiEnvelope } from '@/lib/apiClient';
import { toast } from '@/components/ui/toast';
import { getErrorMessage } from '@/lib/errorMessage';
import type { IntegrationConnection, UpdateIntegrationConnectionPayload } from '@/types/admin';

// ---- Integration Connection (settings.manage) ----
//
// Singleton resource (no id/uuid) linking this CampaignHQ instance to a
// partner's TaskFarm instance — mirrors the PlatformTreasury singleton shape.
// The three values (base_url, api_key, webhook_secret) are produced on the
// TaskFarm side via TaskFarmAdmin's "Add Source → Issue Key → Rotate Secret"
// flow and previously had to be hand-set in `.env` by a developer. Secrets
// are write-only: GET/PATCH both return `secrets_configured` (which keys are
// set) but never the raw values.

export function useIntegrationConnection() {
  return useQuery({
    queryKey: ['admin-integration-connection'],
    queryFn: async () => (await apiClient.get<ApiEnvelope<IntegrationConnection>>('/integration-connection')).data,
  });
}

export function useUpdateIntegrationConnection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateIntegrationConnectionPayload) =>
      apiClient.patch<ApiEnvelope<IntegrationConnection>>('/integration-connection', payload).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-integration-connection'] });
      toast.add({ title: 'Integration connection updated', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to update integration connection', description: getErrorMessage(error), type: 'error' });
    },
  });
}
