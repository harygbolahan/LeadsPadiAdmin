import { useAdminStore } from '@/stores/useAdminStore';
import type { Permission } from '@/types/admin';

/**
 * Custom hook to check if the active admin user has specific permission(s).
 * Super Admin bypasses all checks via Gate::before rule.
 */
export function useAdminPermission(permission: Permission | Permission[]): boolean {
  const currentAdmin = useAdminStore((state) => state.currentAdmin);
  const activeRoleOverride = useAdminStore((state) => state.activeRoleOverride);

  const effectiveRole = activeRoleOverride || currentAdmin?.role;
  if (!effectiveRole) return false;

  // Super Admin bypasses all permission checks (Gate::before)
  if (effectiveRole.name === 'Super Admin') return true;

  const required = Array.isArray(permission) ? permission : [permission];
  return required.every((p) => effectiveRole.permissions.includes(p));
}
