import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, type ApiEnvelope } from '@/lib/apiClient';
import { toast } from '@/components/ui/toast';
import { getErrorMessage } from '@/lib/errorMessage';
import type { AdminUser } from '@/stores/authStore';
import type { Permission, Role } from '@/types/admin';

export function useRoles() {
  return useQuery({
    queryKey: ['admin-roles'],
    queryFn: async () => (await apiClient.get<ApiEnvelope<Role[]>>('/roles')).data,
    staleTime: 60_000,
  });
}

export function usePermissionCatalog() {
  return useQuery({
    queryKey: ['admin-permissions'],
    queryFn: async () => (await apiClient.get<ApiEnvelope<Permission[]>>('/permissions')).data,
    staleTime: Infinity,
  });
}

export function useCreateRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { name: string; permissions: Permission[] }) =>
      apiClient.post<ApiEnvelope<Role>>('/roles', payload).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-roles'] });
      toast.add({ title: 'Role created', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to create role', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useUpdateRolePermissions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ roleId, permissions }: { roleId: number; permissions: Permission[] }) =>
      apiClient.patch<ApiEnvelope<Role>>(`/roles/${roleId}/permissions`, { permissions }).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-roles'] });
      toast.add({ title: 'Role permissions updated', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to update role permissions', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useDeleteRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (roleId: number) => apiClient.delete<void>(`/roles/${roleId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-roles'] });
      toast.add({ title: 'Role deleted', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to delete role', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useAdminTeam() {
  return useQuery({
    queryKey: ['admin-team'],
    queryFn: async () => (await apiClient.get<ApiEnvelope<AdminUser[]>>('/admin-users')).data,
    staleTime: 30_000,
  });
}

export function useCreateAdminUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { name: string; email: string; password: string; role: string }) =>
      apiClient.post<ApiEnvelope<AdminUser>>('/admin-users', payload).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-team'] });
      queryClient.invalidateQueries({ queryKey: ['admin-roles'] });
      toast.add({ title: 'Team member added', type: 'success' });
    },
  });
}

export function useUpdateAdminStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ adminUserId, isActive }: { adminUserId: string; isActive: boolean }) =>
      apiClient
        .patch<ApiEnvelope<AdminUser>>(`/admin-users/${adminUserId}/status`, { is_active: isActive })
        .then((r) => r.data),
    onSuccess: (admin) => {
      queryClient.invalidateQueries({ queryKey: ['admin-team'] });
      toast.add({ title: admin.is_active ? 'Team member reactivated' : 'Team member deactivated', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to update team member', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useAssignAdminRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ adminUserId, role }: { adminUserId: string; role: string }) =>
      apiClient
        .patch<ApiEnvelope<AdminUser>>(`/admin-users/${adminUserId}/roles`, { role })
        .then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-team'] });
      queryClient.invalidateQueries({ queryKey: ['admin-roles'] });
      toast.add({ title: 'Admin role assigned', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to assign admin role', description: getErrorMessage(error), type: 'error' });
    },
  });
}
