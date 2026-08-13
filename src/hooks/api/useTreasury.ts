import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, type ApiEnvelope } from '@/lib/apiClient';
import type { PlatformTreasury, PlatformTreasuryTransaction } from '@/types/admin';

// ---- Platform Treasury (wallets.view / wallets.adjust) ----
//
// The company's own balance for paying fulfillment partners like TaskFarm —
// distinct from any advertiser's Wallet. Singleton resource (no id/uuid), so
// the query key carries no params. The transactions endpoint is cursor-paginated
// but — unlike wallet transactions — returns the raw cursor string directly at
// `meta.next_cursor` rather than a `links.next` URL to parse, so this hook shape
// intentionally doesn't reuse ApiListEnvelope.

interface PlatformTreasuryTransactionsResponse {
  data: PlatformTreasuryTransaction[];
  meta: {
    next_cursor: string | null;
  };
}

export function usePlatformTreasury() {
  return useQuery({
    queryKey: ['admin-platform-treasury'],
    queryFn: async () => (await apiClient.get<ApiEnvelope<PlatformTreasury>>('/platform-treasury')).data,
  });
}

export function usePlatformTreasuryTransactions(cursor?: string) {
  const search = cursor ? `?cursor=${encodeURIComponent(cursor)}` : '';
  return useQuery({
    queryKey: ['admin-platform-treasury-transactions', cursor],
    queryFn: () => apiClient.get<PlatformTreasuryTransactionsResponse>(`/platform-treasury/transactions${search}`),
    placeholderData: (prev) => prev,
  });
}

export function useFundPlatformTreasury() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ amount_cents, reason }: { amount_cents: number; reason: string }) =>
      apiClient.post<ApiEnvelope<{ balance_cents: number }>>('/platform-treasury/fund', { amount_cents, reason }).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-platform-treasury'] });
      queryClient.invalidateQueries({ queryKey: ['admin-platform-treasury-transactions'] });
    },
  });
}
