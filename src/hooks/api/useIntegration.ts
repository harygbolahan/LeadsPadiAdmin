import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, type ApiEnvelope } from '@/lib/apiClient';
import { toast } from '@/components/ui/toast';
import { getErrorMessage } from '@/lib/errorMessage';
import type {
  IntegrationConnection,
  IntegrationConnectionTestResult,
  IntegrationSyncSummary,
  UpdateIntegrationConnectionPayload,
} from '@/types/admin';

// ---- Integration Connection (settings.manage) ----
//
// Singleton resource (no id/uuid) linking this LeadsPadi instance to a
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
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['admin-integration-connection'] });
      queryClient.invalidateQueries({ queryKey: ['admin-platforms'] });
      queryClient.invalidateQueries({ queryKey: ['admin-campaign-types'] });
      toast.add({
        title: 'Integration connection updated',
        description: data.sync && data.sync.attempted > 0 ? syncSummaryText(data.sync) : undefined,
        type: data.sync && data.sync.failed > 0 ? 'warning' : 'success',
      });
    },
    // The page shows the reason inline (with a "Save anyway" option), so no toast here.
  });
}

/** Dry-run a base URL + API key (either may be omitted to test the stored one) without saving. */
export function useTestIntegrationConnection() {
  return useMutation({
    mutationFn: (payload: { base_url?: string; api_key?: string }) =>
      apiClient.post<ApiEnvelope<IntegrationConnectionTestResult>>('/integration-connection/test', payload).then((r) => r.data),
    onError: (error) => {
      toast.add({ title: 'Connection test failed to run', description: getErrorMessage(error), type: 'error' });
    },
  });
}

/** Push every platform / campaign type that never reached TaskFarm. */
export function useSyncPendingIntegration() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiClient.post<ApiEnvelope<IntegrationSyncSummary>>('/integration-sync-failures/retry-all').then((r) => r.data),
    onSuccess: (summary) => {
      queryClient.invalidateQueries({ queryKey: ['admin-platforms'] });
      queryClient.invalidateQueries({ queryKey: ['admin-campaign-types'] });
      toast.add({
        title: summary.attempted === 0 ? 'Nothing to sync' : summary.failed === 0 ? 'Synced with TaskFarm' : 'Some items still failed',
        description: summary.attempted === 0 ? undefined : syncSummaryText(summary),
        type: summary.failed > 0 ? 'warning' : 'success',
      });
    },
    onError: (error) => {
      toast.add({ title: 'Sync failed', description: getErrorMessage(error), type: 'error' });
    },
  });
}

function syncSummaryText({ attempted, succeeded, failed }: IntegrationSyncSummary): string {
  return failed === 0
    ? `${succeeded} item${succeeded === 1 ? '' : 's'} pushed to TaskFarm.`
    : `${succeeded} of ${attempted} pushed to TaskFarm; ${failed} still failing — see the error on each platform.`;
}
