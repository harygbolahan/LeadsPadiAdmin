import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, type ApiEnvelope } from '@/lib/apiClient';
import { toast } from '@/components/ui/toast';
import { getErrorMessage } from '@/lib/errorMessage';

export interface SettingDefinition {
  type: 'bool' | 'int' | 'numeric' | 'string' | 'enum';
  default: unknown;
  options?: string[];
  nullable?: boolean;
}

/** GET /admin/settings is a deliberate one-off deviation from the standard { data } envelope — it adds a sibling `definitions` key. */
export interface SettingsGetResponse {
  data: Record<string, unknown>;
  definitions: Record<string, SettingDefinition>;
}

export function usePlatformSettings() {
  return useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => apiClient.get<SettingsGetResponse>('/settings'),
  });
}

export function useUpdatePlatformSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (settings: Record<string, unknown>) =>
      apiClient.patch<ApiEnvelope<Record<string, unknown>>>('/settings', { settings }).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      toast.add({ title: 'Settings updated', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to update settings', description: getErrorMessage(error), type: 'error' });
    },
  });
}
