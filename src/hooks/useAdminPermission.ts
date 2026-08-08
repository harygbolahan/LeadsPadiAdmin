import { useAuthStore } from '@/stores/authStore';
import { useRoles } from '@/hooks/api/useRoles';
import type { Permission } from '@/types/admin';

/**
 * Checks whether the current admin has the given permission(s).
 *
 * `GET /admin/auth/me` only returns role *names*, not their permissions, so
 * this cross-references the cached `GET /admin/roles` catalog to resolve the
 * effective permission set. Super Admin bypasses all checks (`Gate::before`
 * on the backend grants it everything regardless of its stored permission rows).
 */
export function useAdminPermission(permission: Permission | Permission[]): boolean {
  const roleNames = useAuthStore((state) => state.admin?.roles ?? []);
  const { data: roleCatalog } = useRoles();

  if (roleNames.includes('Super Admin')) return true;
  if (!roleCatalog) return false;

  const effectivePermissions = new Set(
    roleCatalog.filter((role) => roleNames.includes(role.name)).flatMap((role) => role.permissions),
  );

  const required = Array.isArray(permission) ? permission : [permission];
  return required.every((p) => effectivePermissions.has(p));
}
