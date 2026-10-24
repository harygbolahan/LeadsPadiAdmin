import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, type ApiEnvelope, type ApiMessage } from '@/lib/apiClient';
import { toast } from '@/components/ui/toast';
import { getErrorMessage } from '@/lib/errorMessage';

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
    onSuccess: () => {
      toast.add({ title: 'Password reset link sent', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to send reset link', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: (payload: { token: string; email: string; password: string; password_confirmation: string }) =>
      apiClient.post<ApiMessage>('/auth/password/reset', payload),
    onSuccess: () => {
      toast.add({ title: 'Password reset', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to reset password', description: getErrorMessage(error), type: 'error' });
    },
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-sessions'] });
      toast.add({ title: 'Session revoked', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to revoke session', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useEnableTwoFactor() {
  return useMutation({
    mutationFn: () => apiClient.post<ApiEnvelope<TwoFactorSetup>>('/auth/two-factor/enable').then((r) => r.data),
    onError: (error) => {
      toast.add({ title: 'Failed to start 2FA setup', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useConfirmTwoFactor() {
  return useMutation({
    mutationFn: (code: string) => apiClient.post<ApiMessage>('/auth/two-factor/confirm', { code }),
    onSuccess: () => {
      toast.add({ title: 'Two-factor authentication enabled', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to verify code', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useDisableTwoFactor() {
  return useMutation({
    mutationFn: (password: string) => apiClient.delete<ApiMessage>('/auth/two-factor', { password }),
    onSuccess: () => {
      toast.add({ title: 'Two-factor authentication disabled', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to disable 2FA', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useChangePassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { current_password: string; password: string; password_confirmation: string }) =>
      apiClient.patch<ApiMessage>('/auth/password', payload),
    onSuccess: () => {
      // Every other session is revoked server-side.
      queryClient.invalidateQueries({ queryKey: ['admin-sessions'] });
      toast.add({ title: 'Password changed', description: 'Your other sessions have been signed out.', type: 'success' });
    },
  });
}
