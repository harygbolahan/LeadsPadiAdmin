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
  organization_id: number;
  created_at: string;
}

export interface SyncFailedCampaignQueueItem {
  uuid: string;
  name: string;
  organization_id: number;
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
  organization_id: number;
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
