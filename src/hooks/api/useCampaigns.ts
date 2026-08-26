import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, type ApiEnvelope, type ApiListEnvelope } from '@/lib/apiClient';
import { toast } from '@/components/ui/toast';
import { getErrorMessage } from '@/lib/errorMessage';
import type { Campaign, CampaignAssetReviewResult, CampaignType, Platform } from '@/types/admin';

// ---- Platforms (settings.manage) — CampaignHQ owns this catalog; every
// write pushes to TaskFarm instantly (see PlatformService on the backend). ----

export function usePlatforms() {
  return useQuery({
    queryKey: ['admin-platforms'],
    queryFn: async () => (await apiClient.get<ApiEnvelope<Platform[]>>('/platforms')).data,
  });
}

export interface PlatformPayload {
  name: string;
  slug: string;
  icon?: string | null;
  sort_order?: number;
}

export function useCreatePlatform() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: PlatformPayload) =>
      apiClient.post<ApiEnvelope<Platform>>('/platforms', payload).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-platforms'] });
      toast.add({ title: 'Platform created', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to create platform', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useUpdatePlatform() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<PlatformPayload> }) =>
      apiClient.patch<ApiEnvelope<Platform>>(`/platforms/${id}`, payload).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-platforms'] });
      toast.add({ title: 'Platform updated', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to update platform', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useDisablePlatform() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.post<ApiEnvelope<Platform>>(`/platforms/${id}/disable`).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-platforms'] });
      toast.add({ title: 'Platform disabled', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to disable platform', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useEnablePlatform() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.post<ApiEnvelope<Platform>>(`/platforms/${id}/enable`).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-platforms'] });
      toast.add({ title: 'Platform enabled', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to enable platform', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useDeletePlatform() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/platforms/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-platforms'] });
      toast.add({ title: 'Platform deleted', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to delete platform', description: getErrorMessage(error), type: 'error' });
    },
  });
}

// ---- Campaign Types (settings.manage) ----

export function useCampaignTypes() {
  return useQuery({
    queryKey: ['admin-campaign-types'],
    queryFn: async () => (await apiClient.get<ApiEnvelope<CampaignType[]>>('/campaign-types')).data,
  });
}

export interface CampaignTypePayload {
  slug: string;
  platform_id: string;
  action: string;
  display_name: string;
  description?: string | null;
  icon?: string | null;
  unit_label: string;
  default_unit_price_cents: number;
  requires_asset?: boolean;
  fulfillment_mode?: 'manual_review' | 'auto';
  sort_order?: number;
  /** What CampaignHQ pays the fulfillment partner per unit, in cents. Null lets the partner's own default rate apply. */
  payout_rate_cents?: number | null;
}

export function useCreateCampaignType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CampaignTypePayload) =>
      apiClient.post<ApiEnvelope<CampaignType>>('/campaign-types', payload).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-campaign-types'] });
      toast.add({ title: 'Campaign type created', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to create campaign type', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useUpdateCampaignType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<CampaignTypePayload> }) =>
      apiClient.patch<ApiEnvelope<CampaignType>>(`/campaign-types/${id}`, payload).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-campaign-types'] });
      toast.add({ title: 'Campaign type updated', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to update campaign type', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useDisableCampaignType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.post<ApiEnvelope<CampaignType>>(`/campaign-types/${id}/disable`).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-campaign-types'] });
      toast.add({ title: 'Campaign type disabled', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to disable campaign type', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useEnableCampaignType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.post<ApiEnvelope<CampaignType>>(`/campaign-types/${id}/enable`).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-campaign-types'] });
      toast.add({ title: 'Campaign type enabled', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to enable campaign type', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useDeleteCampaignType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/campaign-types/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-campaign-types'] });
      toast.add({ title: 'Campaign type deleted', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to delete campaign type', description: getErrorMessage(error), type: 'error' });
    },
  });
}

// ---- Moderation Queue (campaigns.view) ----

export interface CampaignListParams {
  status?: string;
  sort?: string;
  direction?: 'asc' | 'desc';
  page?: number;
  per_page?: number;
}

export function useCampaignsList(params: CampaignListParams) {
  const search = new URLSearchParams();
  if (params.status) search.set('status', params.status);
  if (params.sort) search.set('sort', params.sort);
  if (params.direction) search.set('direction', params.direction);
  if (params.page) search.set('page', String(params.page));
  if (params.per_page) search.set('per_page', String(params.per_page));

  return useQuery({
    queryKey: ['admin-campaigns-list', params],
    queryFn: () => apiClient.get<ApiListEnvelope<Campaign>>(`/campaigns?${search.toString()}`),
    placeholderData: (prev) => prev,
  });
}

/**
 * GET /admin/campaigns/{campaign} 500s unconditionally (missing `syncs()` relation
 * server-side — see campaigns.md). There is no working single-campaign detail fetch,
 * so callers that only have a uuid (e.g. a direct URL visit or a dashboard queue link)
 * fall back to pulling a large unfiltered page of the moderation list and searching it
 * client-side. Uses its own query key — never share a query key between a flat-array
 * fetch like this and the paginated envelope `useCampaignsList` returns.
 */
export function useCampaignLookup(uuid: string | undefined) {
  return useQuery({
    queryKey: ['admin-campaign-lookup', uuid],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiListEnvelope<Campaign>>('/campaigns?per_page=100');
      return data.find((c) => c.id === uuid) ?? null;
    },
    enabled: !!uuid,
  });
}

export function useApproveCampaign() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.post<ApiEnvelope<Campaign>>(`/campaigns/${id}/approve`).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-campaigns-list'] });
      queryClient.invalidateQueries({ queryKey: ['admin-campaign-lookup'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-queues'] });
      toast.add({ title: 'Campaign approved', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to approve campaign', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useRejectCampaign() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      apiClient.post<ApiEnvelope<Campaign>>(`/campaigns/${id}/reject`, { reason }).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-campaigns-list'] });
      queryClient.invalidateQueries({ queryKey: ['admin-campaign-lookup'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-queues'] });
      toast.add({ title: 'Campaign rejected', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to reject campaign', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useCancelCampaign() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.post<ApiEnvelope<Campaign>>(`/campaigns/${id}/cancel`).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-campaigns-list'] });
      queryClient.invalidateQueries({ queryKey: ['admin-campaign-lookup'] });
      toast.add({ title: 'Campaign cancelled', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to cancel campaign', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useDeleteCampaign() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/campaigns/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-campaigns-list'] });
      queryClient.invalidateQueries({ queryKey: ['admin-campaign-lookup'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-queues'] });
      toast.add({ title: 'Campaign deleted', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to delete campaign', description: getErrorMessage(error), type: 'error' });
    },
  });
}

// ---- Asset Review (campaigns.approve) ----

export function useReviewAsset() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ assetId, status, rejection_reason }: { assetId: string; status: 'approved' | 'rejected'; rejection_reason?: string }) =>
      apiClient
        .post<ApiEnvelope<CampaignAssetReviewResult>>(`/campaign-assets/${assetId}/review`, { status, rejection_reason })
        .then((r) => r.data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-campaigns-list'] });
      queryClient.invalidateQueries({ queryKey: ['admin-campaign-lookup'] });
      toast.add({ title: variables.status === 'approved' ? 'Asset approved' : 'Asset rejected', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to review asset', description: getErrorMessage(error), type: 'error' });
    },
  });
}

// ---- Sync Retry (campaigns.approve) ----

export function useSyncFailedCampaigns(cursor?: string) {
  const search = cursor ? `?cursor=${encodeURIComponent(cursor)}` : '';
  return useQuery({
    queryKey: ['admin-campaigns-sync-failed', cursor],
    queryFn: () => apiClient.get<ApiListEnvelope<Campaign>>(`/campaigns/sync-failed${search}`),
    placeholderData: (prev) => prev,
  });
}

export function useRetrySync() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.post<ApiEnvelope<Campaign>>(`/campaigns/${id}/retry-sync`).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-campaigns-sync-failed'] });
      queryClient.invalidateQueries({ queryKey: ['admin-campaigns-list'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-queues'] });
      toast.add({ title: 'Sync retried', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to retry sync', description: getErrorMessage(error), type: 'error' });
    },
  });
}
