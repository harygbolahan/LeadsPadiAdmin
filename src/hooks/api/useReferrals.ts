import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, type ApiEnvelope, type ApiListEnvelope } from '@/lib/apiClient';
import { toast } from '@/components/ui/toast';
import { getErrorMessage } from '@/lib/errorMessage';
import type { ReferralCommission, ReferralPayoutRequest } from '@/types/admin';

export function useReferralCommissions(cursor?: string) {
  const search = cursor ? `?cursor=${encodeURIComponent(cursor)}` : '';
  return useQuery({
    queryKey: ['admin-referral-commissions', cursor],
    queryFn: () => apiClient.get<ApiListEnvelope<ReferralCommission>>(`/referrals/commissions${search}`),
    placeholderData: (prev) => prev,
  });
}

export function useReferralPayouts(params: { status?: string; cursor?: string }) {
  const search = new URLSearchParams();
  if (params.status) search.set('status', params.status);
  if (params.cursor) search.set('cursor', params.cursor);

  return useQuery({
    queryKey: ['admin-referral-payouts', params],
    queryFn: () => apiClient.get<ApiListEnvelope<ReferralPayoutRequest>>(`/referrals/payouts?${search.toString()}`),
    placeholderData: (prev) => prev,
  });
}

export function useApproveReferralPayout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.post<ApiEnvelope<ReferralPayoutRequest>>(`/referrals/payouts/${id}/approve`).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-referral-payouts'] });
      queryClient.invalidateQueries({ queryKey: ['admin-referral-commissions'] });
      toast.add({ title: 'Referral payout approved', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to approve referral payout', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useRejectReferralPayout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      apiClient.post<ApiEnvelope<ReferralPayoutRequest>>(`/referrals/payouts/${id}/reject`, { reason }).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-referral-payouts'] });
      queryClient.invalidateQueries({ queryKey: ['admin-referral-commissions'] });
      toast.add({ title: 'Referral payout rejected', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to reject referral payout', description: getErrorMessage(error), type: 'error' });
    },
  });
}
