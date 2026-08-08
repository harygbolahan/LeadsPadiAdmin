import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, type ApiEnvelope } from '@/lib/apiClient';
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
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-roles'] }),
  });
}

export function useUpdateRolePermissions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ roleId, permissions }: { roleId: number; permissions: Permission[] }) =>
      apiClient.patch<ApiEnvelope<Role>>(`/roles/${roleId}/permissions`, { permissions }).then((r) => r.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-roles'] }),
  });
}

export function useDeleteRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (roleId: number) => apiClient.delete<void>(`/roles/${roleId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-roles'] }),
  });
}

export function useAssignAdminRole() {
  return useMutation({
    mutationFn: ({ adminUserId, role }: { adminUserId: string; role: string }) =>
      apiClient
        .patch<ApiEnvelope<AdminUser>>(`/admin-users/${adminUserId}/roles`, { role })
        .then((r) => r.data),
  });
}
