import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, type ApiEnvelope, type ApiListEnvelope } from '@/lib/apiClient';
import { toast } from '@/components/ui/toast';
import { getErrorMessage } from '@/lib/errorMessage';
import type {
  Coupon,
  CouponType,
  FeeComponent,
  PaymentProviderAdmin,
  ReconciliationReport,
  RevenueReport,
  SalesAnalysis,
  TaxSetting,
  UpdatePaymentProviderPayload,
  Wallet,
  WalletFunding,
  WalletTransaction,
  Withdrawal,
} from '@/types/admin';

// ---- Wallets ----

export function useWallet(uuid: string | undefined) {
  return useQuery({
    queryKey: ['admin-wallet', uuid],
    queryFn: async () => (await apiClient.get<ApiEnvelope<Wallet>>(`/wallets/${uuid}`)).data,
    enabled: !!uuid,
  });
}

export function useWalletTransactions(uuid: string | undefined, params: { type?: string; cursor?: string }) {
  const search = new URLSearchParams();
  if (params.type) search.set('type', params.type);
  if (params.cursor) search.set('cursor', params.cursor);

  return useQuery({
    queryKey: ['admin-wallet-transactions', uuid, params],
    queryFn: () => apiClient.get<ApiListEnvelope<WalletTransaction>>(`/wallets/${uuid}/transactions?${search.toString()}`),
    enabled: !!uuid,
    placeholderData: (prev) => prev,
  });
}

export function useFundWalletByEmail() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ email, amount_cents, reason }: { email: string; amount_cents: number; reason: string }) =>
      apiClient.post<ApiEnvelope<Wallet>>('/wallets/fund-by-email', { email, amount_cents, reason }).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-wallet'] });
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-user'] });
      toast.add({ title: 'Wallet funded', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to fund wallet', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useAdjustWallet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ uuid, amount_cents, is_credit, reason }: { uuid: string; amount_cents: number; is_credit: boolean; reason: string }) =>
      apiClient.post<ApiEnvelope<Wallet>>(`/wallets/${uuid}/adjust`, { amount_cents, is_credit, reason }).then((r) => r.data),
    onSuccess: (_, { uuid, is_credit }) => {
      queryClient.invalidateQueries({ queryKey: ['admin-wallet', uuid] });
      queryClient.invalidateQueries({ queryKey: ['admin-wallet-transactions', uuid] });
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-user'] });
      toast.add({ title: is_credit ? 'Wallet credited' : 'Wallet debited', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to adjust wallet', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useFreezeWallet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (uuid: string) => apiClient.post<ApiEnvelope<{ is_frozen: boolean }>>(`/wallets/${uuid}/freeze`).then((r) => r.data),
    onSuccess: (_, uuid) => {
      queryClient.invalidateQueries({ queryKey: ['admin-wallet', uuid] });
      toast.add({ title: 'Wallet frozen', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to freeze wallet', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useUnfreezeWallet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (uuid: string) => apiClient.post<ApiEnvelope<{ is_frozen: boolean }>>(`/wallets/${uuid}/unfreeze`).then((r) => r.data),
    onSuccess: (_, uuid) => {
      queryClient.invalidateQueries({ queryKey: ['admin-wallet', uuid] });
      toast.add({ title: 'Wallet unfrozen', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to unfreeze wallet', description: getErrorMessage(error), type: 'error' });
    },
  });
}

// ---- Wallet Fundings ----

export function useConfirmFunding() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (uuid: string) => apiClient.post<ApiEnvelope<WalletFunding>>(`/wallet-fundings/${uuid}/confirm`).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-wallet'] });
      queryClient.invalidateQueries({ queryKey: ['admin-refund-requests'] });
      toast.add({ title: 'Funding confirmed', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to confirm funding', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useRejectFunding() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (uuid: string) => apiClient.post<ApiEnvelope<WalletFunding>>(`/wallet-fundings/${uuid}/reject`).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-wallet'] });
      toast.add({ title: 'Funding rejected', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to reject funding', description: getErrorMessage(error), type: 'error' });
    },
  });
}

// ---- Withdrawals ----

export function useWithdrawals(params: { status?: string; page?: number; per_page?: number }) {
  const search = new URLSearchParams();
  if (params.status) search.set('status', params.status);
  if (params.page) search.set('page', String(params.page));
  if (params.per_page) search.set('per_page', String(params.per_page));

  return useQuery({
    queryKey: ['admin-withdrawals', params],
    queryFn: () => apiClient.get<ApiListEnvelope<Withdrawal>>(`/withdrawals?${search.toString()}`),
    placeholderData: (prev) => prev,
  });
}

export function useApproveWithdrawal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (uuid: string) => apiClient.post<ApiEnvelope<Withdrawal>>(`/withdrawals/${uuid}/approve`).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-withdrawals'] });
      toast.add({ title: 'Withdrawal approved', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to approve withdrawal', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useRejectWithdrawal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (uuid: string) => apiClient.post<ApiEnvelope<Withdrawal>>(`/withdrawals/${uuid}/reject`).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-withdrawals'] });
      toast.add({ title: 'Withdrawal rejected', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to reject withdrawal', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useMarkWithdrawalPaid() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (uuid: string) => apiClient.post<ApiEnvelope<Withdrawal>>(`/withdrawals/${uuid}/mark-paid`).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-withdrawals'] });
      toast.add({ title: 'Withdrawal marked as paid', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to mark withdrawal as paid', description: getErrorMessage(error), type: 'error' });
    },
  });
}

// ---- Refund Requests (read-only — WalletFunding rows with refund_status partial/full) ----

export function useRefundRequests(params: { status?: 'partial' | 'full'; page?: number; per_page?: number }) {
  const search = new URLSearchParams();
  if (params.status) search.set('status', params.status);
  if (params.page) search.set('page', String(params.page));
  if (params.per_page) search.set('per_page', String(params.per_page));

  return useQuery({
    queryKey: ['admin-refund-requests', params],
    queryFn: () => apiClient.get<ApiListEnvelope<WalletFunding>>(`/refund-requests?${search.toString()}`),
    placeholderData: (prev) => prev,
  });
}

// ---- Fee Components & Tax ----

export function useFeeComponents() {
  return useQuery({
    queryKey: ['admin-fee-components'],
    queryFn: async () => (await apiClient.get<ApiEnvelope<FeeComponent[]>>('/platform-fee-components')).data,
  });
}

export function useUpdateFeeComponent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ code, rate_value, is_enabled }: { code: string; rate_value?: number; is_enabled?: boolean }) =>
      apiClient.patch<ApiEnvelope<FeeComponent>>(`/platform-fee-components/${code}`, { rate_value, is_enabled }).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-fee-components'] });
      toast.add({ title: 'Fee component updated', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to update fee component', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useTaxSetting() {
  return useQuery({
    queryKey: ['admin-tax-setting'],
    queryFn: async () => (await apiClient.get<ApiEnvelope<TaxSetting>>('/settings/tax')).data,
  });
}

export function useUpdateTaxSetting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<TaxSetting>) =>
      apiClient.patch<ApiEnvelope<Partial<TaxSetting>>>('/settings/tax', payload).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tax-setting'] });
      toast.add({ title: 'Tax setting updated', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to update tax setting', description: getErrorMessage(error), type: 'error' });
    },
  });
}

// ---- Payment Providers ----

export function usePaymentProviders() {
  return useQuery({
    queryKey: ['admin-payment-providers'],
    queryFn: async () => (await apiClient.get<ApiEnvelope<PaymentProviderAdmin[]>>('/payment-providers')).data,
  });
}

export function useUpdatePaymentProvider() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ code, ...payload }: UpdatePaymentProviderPayload & { code: string }) =>
      apiClient.patch<ApiEnvelope<PaymentProviderAdmin>>(`/payment-providers/${code}`, payload).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-payment-providers'] });
      toast.add({ title: 'Payment provider updated', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to update payment provider', description: getErrorMessage(error), type: 'error' });
    },
  });
}

// ---- Coupons ----

/**
 * `GET /admin/coupons` doesn't follow CONVENTIONS.md's cursor envelope like every
 * other cursor-paginated endpoint in this API (audit-logs, sync-failed campaigns,
 * wallet transactions all match the doc exactly — confirmed live). It instead
 * returns the raw, un-enveloped `CursorPaginator::toArray()` nested inside the
 * generic `{ data: ... }` wrapper, so the array is at `data.data`, not `data`.
 * Normalize it here so `CouponsPage` can use the same shape as every other list.
 */
interface RawCouponCursorPage {
  data: Coupon[];
  path: string;
  per_page: number;
  next_cursor: string | null;
  next_page_url: string | null;
  prev_cursor: string | null;
  prev_page_url: string | null;
}

export function useCoupons(cursor?: string) {
  const search = cursor ? `?cursor=${encodeURIComponent(cursor)}` : '';
  return useQuery({
    queryKey: ['admin-coupons', cursor],
    queryFn: async (): Promise<ApiListEnvelope<Coupon>> => {
      const { data: raw } = await apiClient.get<ApiEnvelope<RawCouponCursorPage>>(`/coupons${search}`);
      return {
        data: raw.data,
        links: { first: null, last: null, prev: raw.prev_page_url, next: raw.next_page_url },
        meta: { path: raw.path, per_page: raw.per_page, next_cursor: raw.next_cursor, prev_cursor: raw.prev_cursor },
      };
    },
    placeholderData: (prev) => prev,
  });
}

export interface CreateCouponPayload {
  code: string;
  type: CouponType;
  value: number;
  min_funding_cents?: number;
  max_redemptions?: number;
  max_redemptions_per_user?: number;
  starts_at?: string;
  expires_at?: string;
  is_enabled?: boolean;
}

export function useCreateCoupon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateCouponPayload) => apiClient.post<ApiEnvelope<Coupon>>('/coupons', payload).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
      toast.add({ title: 'Coupon created', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to create coupon', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useUpdateCoupon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ uuid, ...payload }: { uuid: string; is_enabled?: boolean; expires_at?: string | null; max_redemptions?: number }) =>
      apiClient.patch<ApiEnvelope<Coupon>>(`/coupons/${uuid}`, payload).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
      toast.add({ title: 'Coupon updated', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to update coupon', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useDeleteCoupon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (uuid: string) => apiClient.delete<void>(`/coupons/${uuid}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
      toast.add({ title: 'Coupon deleted', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to delete coupon', description: getErrorMessage(error), type: 'error' });
    },
  });
}

// ---- Financial Reports ----

export function useRevenueReport(from: string, to: string) {
  return useQuery({
    queryKey: ['admin-revenue-report', from, to],
    queryFn: async () =>
      (await apiClient.get<ApiEnvelope<RevenueReport>>(`/reports/revenue?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`)).data,
    enabled: !!from && !!to,
  });
}

export function useSalesAnalysis(from: string, to: string) {
  return useQuery({
    queryKey: ['admin-sales-analysis', from, to],
    queryFn: async () =>
      (await apiClient.get<ApiEnvelope<SalesAnalysis>>(`/reports/sales-analysis?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`)).data,
    enabled: !!from && !!to,
  });
}

export function useReconciliationReport() {
  return useQuery({
    queryKey: ['admin-reconciliation-report'],
    queryFn: async () => (await apiClient.get<ApiEnvelope<ReconciliationReport>>('/reports/reconciliation')).data,
  });
}
