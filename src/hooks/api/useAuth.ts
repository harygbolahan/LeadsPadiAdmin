import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, type ApiEnvelope, type ApiMessage } from '@/lib/apiClient';

export interface AdminSession {
  id: number;
  name: string;
  last_used_at: string | null;
  expires_at: string | null;
  current: boolean;
}

export interface TwoFactorSetup {
  secret: string;
  qr_code_url: string;
  recovery_codes: string[];
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (email: string) => apiClient.post<ApiMessage>('/auth/password/forgot', { email }),
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: (payload: { token: string; email: string; password: string; password_confirmation: string }) =>
      apiClient.post<ApiMessage>('/auth/password/reset', payload),
  });
}

export function useSessions() {
  return useQuery({
    queryKey: ['admin-sessions'],
    queryFn: async () => (await apiClient.get<ApiEnvelope<AdminSession[]>>('/auth/sessions')).data,
  });
}

export function useRevokeSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiClient.delete<void>(`/auth/sessions/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-sessions'] }),
  });
}

export function useEnableTwoFactor() {
  return useMutation({
    mutationFn: () => apiClient.post<ApiEnvelope<TwoFactorSetup>>('/auth/two-factor/enable').then((r) => r.data),
  });
}

export function useConfirmTwoFactor() {
  return useMutation({
    mutationFn: (code: string) => apiClient.post<ApiMessage>('/auth/two-factor/confirm', { code }),
  });
}

export function useDisableTwoFactor() {
  return useMutation({
    mutationFn: (password: string) => apiClient.delete<ApiMessage>('/auth/two-factor', { password }),
  });
}
