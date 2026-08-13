import { useQuery } from '@tanstack/react-query';
import { apiClient, type ApiEnvelope } from '@/lib/apiClient';

export interface DashboardSummary {
  completed_units: number;
  spend_cents: number;
  active_advertisers: number;
  new_advertisers: number;
  fee_revenue_cents: number;
  tax_revenue_cents: number;
  funding_volume_cents: number;
  withdrawal_volume_cents: number;
}

interface QueueSection<T> {
  count: number;
  items: T[];
}

export interface PendingCampaignQueueItem {
  uuid: string;
  name: string;
  user_id: number;
  created_at: string;
}

export interface SyncFailedCampaignQueueItem {
  uuid: string;
  name: string;
  user_id: number;
  updated_at: string;
}

export interface PendingWithdrawalQueueItem {
  uuid: string;
  wallet_id: number;
  amount_cents: number;
  created_at: string;
}

export interface OpenTicketQueueItem {
  uuid: string;
  subject: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  opened_by_user_id: number;
  created_at: string;
}

export interface DashboardQueues {
  pending_campaigns?: QueueSection<PendingCampaignQueueItem>;
  sync_failed_campaigns?: QueueSection<SyncFailedCampaignQueueItem>;
  pending_withdrawals?: QueueSection<PendingWithdrawalQueueItem>;
  open_support_tickets?: QueueSection<OpenTicketQueueItem>;
}

export function useDashboardSummary(from: string, to: string) {
  return useQuery({
    queryKey: ['admin-dashboard-summary', from, to],
    queryFn: async () =>
      (
        await apiClient.get<ApiEnvelope<DashboardSummary>>(
          `/dashboard/summary?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
        )
      ).data,
  });
}

export function useDashboardQueues() {
  return useQuery({
    queryKey: ['admin-dashboard-queues'],
    queryFn: async () => (await apiClient.get<ApiEnvelope<DashboardQueues>>('/dashboard/queues')).data,
  });
}

export interface RevenueByCampaignTypeRow {
  campaign_type_id: string;
  display_name: string;
  revenue_cents: number;
  fulfillment_cost_cents: number;
  margin_cents: number;
}

export interface RevenueByCampaignType {
  by_campaign_type: RevenueByCampaignTypeRow[];
  total_revenue_cents: number;
  total_fulfillment_cost_cents: number;
  total_margin_cents: number;
}

export function useRevenueByCampaignType(from: string, to: string) {
  return useQuery({
    queryKey: ['admin-dashboard-revenue-by-campaign-type', from, to],
    queryFn: async () =>
      (
        await apiClient.get<ApiEnvelope<RevenueByCampaignType>>(
          `/dashboard/revenue-by-campaign-type?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
        )
      ).data,
  });
}
