import React, { useState } from 'react';
import { ShieldCheck, Plus, Edit2, Trash2, UserPlus, Check, Users, Zap } from 'lucide-react';
import {
  useRoles,
  usePermissionCatalog,
  useCreateRole,
  useUpdateRolePermissions,
  useDeleteRole,
  useAssignAdminRole,
} from '@/hooks/api/useRoles';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/Modal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { ApiError } from '@/lib/apiClient';
import { SYSTEM_ROLE_NAMES, type Permission, type Role } from '@/types/admin';

export function RolesPage() {
  const { data: roles = [] } = useRoles();
  const { data: permissionCatalog = [] } = usePermissionCatalog();
  const createRole = useCreateRole();
  const updateRolePermissions = useUpdateRolePermissions();
  const deleteRole = useDeleteRole();
  const assignAdminRole = useAssignAdminRole();
  const canManage = useAdminPermission('roles.manage');

  // Modal state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [deletingRoleId, setDeletingRoleId] = useState<number | null>(null);

  // Form state
  const [roleName, setRoleName] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<Permission[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  // Assign Role to Admin User by UUID state
  const [targetAdminUuid, setTargetAdminUuid] = useState('');
  const [assignedRoleName, setAssignedRoleName] = useState('');
  const [assignError, setAssignError] = useState('');
  const [assignSuccess, setAssignSuccess] = useState(false);

  const openCreateModal = () => {
    setRoleName('');
    setSelectedPermissions([]);
    setErrorMsg('');
    setIsCreateModalOpen(true);
  };

  const openEditModal = (role: Role) => {
    setEditingRole(role);
    setRoleName(role.name);
    setSelectedPermissions([...role.permissions]);
    setErrorMsg('');
  };

  const togglePermission = (perm: Permission) => {
    if (selectedPermissions.includes(perm)) {
      setSelectedPermissions(selectedPermissions.filter((p) => p !== perm));
    } else {
      setSelectedPermissions([...selectedPermissions, perm]);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!roleName.trim()) {
      setErrorMsg('Role name is required.');
      return;
    }
    try {
      await createRole.mutateAsync({ name: roleName.trim(), permissions: selectedPermissions });
      setIsCreateModalOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRole) return;
    setErrorMsg('');
    try {
      await updateRolePermissions.mutateAsync({ roleId: editingRole.id, permissions: selectedPermissions });
      setEditingRole(null);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  const handleAssignRoleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetAdminUuid || !assignedRoleName) return;
    setAssignError('');
    try {
      await assignAdminRole.mutateAsync({ adminUserId: targetAdminUuid.trim(), role: assignedRoleName });
      setAssignSuccess(true);
      setTimeout(() => setAssignSuccess(false), 2500);
    } catch (err) {
      setAssignError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  const formatPermissionLabel = (perm: string): string => {
    const parts = perm.split('.');
    if (parts.length === 2) {
      const [resource, action] = parts;
      const resourceNames: Record<string, string> = {
        campaigns: 'Campaigns',
        users: 'Users',
        wallets: 'Wallets',
        withdrawals: 'Payouts',
        coupons: 'Coupons',
        audit_logs: 'Audit Logs',
        reports: 'Reports',
        settings: 'Settings',
        roles: 'Roles & Permissions',
        support: 'Support Tickets',
      };
      const actionNames: Record<string, string> = {
        view: 'View',
        manage: 'Manage',
        approve: 'Approve',
        review: 'Review & Process',
        adjust: 'Adjust Balances',
      };
      const actionStr = actionNames[action] || action;
      const resourceStr = resourceNames[resource] || resource;
      return `${actionStr} ${resourceStr}`;
    }
    return perm.replace(/_/g, ' ');
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card rounded-2xl border border-border p-6 shadow-xs">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary shrink-0 border border-primary/20">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black tracking-tight text-foreground">Roles &amp; Access Controls</h1>
              <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-bold border border-primary/20">
                {roles.length} Active Roles
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Manage administrative access levels, operational permissions, and team member role assignments.
            </p>
          </div>
        </div>

        {canManage && (
          <Button onClick={openCreateModal} className="gap-2 font-bold shadow-xs shrink-0">
            <Plus className="h-4 w-4" />
            Create Custom Role
          </Button>
        )}
      </div>

      {/* Role Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {roles.map((role) => {
          const isSuperAdmin = role.name === 'Super Admin';
          const isSystemRole = (SYSTEM_ROLE_NAMES as readonly string[]).includes(role.name);

          return (
            <div
              key={role.id}
              className={`rounded-2xl border bg-card p-6 shadow-xs flex flex-col justify-between space-y-5 transition-all ${
                isSuperAdmin ? 'border-primary/40 bg-gradient-to-br from-primary/5 via-card to-card' : 'border-border hover:border-border/80'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-black text-foreground tracking-tight">{role.name}</h3>
                      {isSystemRole ? (
                        <Badge className="text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20 px-2 py-0.5">
                          System Role
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5">
                          Custom Role
                        </Badge>
                      )}
                    </div>
                    {role.users_count !== undefined && (
                      <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 mt-1">
                        <Users className="w-3.5 h-3.5 text-primary" /> {role.users_count} Team Member{role.users_count === 1 ? '' : 's'} Assigned
                      </span>
                    )}
                  </div>
                </div>

                {/* Permission Chips */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                    Granted Operational Scope:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {isSuperAdmin ? (
                      <Badge variant="success" className="py-1 px-3 text-xs font-bold gap-1.5">
                        <Zap className="h-3.5 w-3.5" /> Full System Access (Unrestricted Administrator)
                      </Badge>
                    ) : role.permissions.length === 0 ? (
                      <span className="text-xs text-muted-foreground italic">No permissions assigned</span>
                    ) : (
                      role.permissions.map((perm) => (
                        <Badge key={perm} variant="outline" className="text-xs py-1 px-2.5 font-semibold bg-muted/30">
                          {formatPermissionLabel(perm)}
                        </Badge>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Actions Footer */}
              {canManage && (
                <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isSuperAdmin}
                    onClick={() => openEditModal(role)}
                    className="h-8 gap-1.5 font-bold text-xs hover:border-primary"
                  >
                    <Edit2 className="h-3.5 w-3.5 text-primary" /> Edit Permissions
                  </Button>

                  {!isSuperAdmin && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeletingRoleId(role.id)}
                      className="h-8 gap-1.5 font-bold text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete Role
                    </Button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Confirm Delete Role Modal */}
      <ConfirmModal
        isOpen={!!deletingRoleId}
        onClose={() => setDeletingRoleId(null)}
        onConfirm={() => deletingRoleId && deleteRole.mutate(deletingRoleId)}
        title="Delete Role"
        description="Are you sure you want to delete this custom administrative role? Any team members currently assigned to this role will automatically be reassigned to the standard Support role."
        variant="danger"
        confirmText="Delete Role"
      />

      {/* Assign Role to Admin User Section */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-4">
        <div>
          <h2 className="text-lg font-black text-foreground flex items-center gap-2 tracking-tight">
            <UserPlus className="h-5 w-5 text-primary" />
            Assign Role to Team Member
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Enter an administrator user's unique ID to update their assigned system role and access scope.
          </p>
        </div>

        {assignError && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs font-bold text-rose-600 dark:text-rose-400">
            {assignError}
          </div>
        )}

        <form onSubmit={handleAssignRoleSubmit} className="flex flex-col sm:flex-row items-end gap-3 max-w-xl">
          <div className="flex-1 w-full">
            <label className="block text-xs font-bold text-foreground mb-1">
              Admin User ID (UUID)
            </label>
            <input
              type="text"
              value={targetAdminUuid}
              onChange={(e) => setTargetAdminUuid(e.target.value)}
              placeholder="e.g. 9d2f4a1c-6e3b-4a5d-8c9f-1b2a3c4d5e6f"
              required
              className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-xs font-mono font-medium focus:outline-none focus:ring-2 focus:ring-primary/40 transition-colors"
            />
          </div>

          <div className="w-full sm:w-48">
            <label className="block text-xs font-bold text-foreground mb-1">Select Role</label>
            <select
              value={assignedRoleName}
              onChange={(e) => setAssignedRoleName(e.target.value)}
              required
              className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-colors"
            >
              <option value="" disabled>Choose a role...</option>
              {roles.map((r) => (
                <option key={r.id} value={r.name}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <Button type="submit" disabled={assignAdminRole.isPending} className="gap-2 shrink-0 font-bold h-10 px-5 shadow-xs">
            {assignSuccess ? <Check className="h-4 w-4 text-emerald-400" /> : null}
            {assignSuccess ? 'Role Assigned!' : assignAdminRole.isPending ? 'Assigning...' : 'Assign Role'}
          </Button>
        </form>
      </div>

      {/* Create Role Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create Custom Admin Role"
        description="Select the operational permissions to grant to this custom role."
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4 pt-2">
          {errorMsg && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs font-bold text-rose-600 dark:text-rose-400">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-foreground mb-1">Role Name</label>
            <input
              type="text"
              value={roleName}
              onChange={(e) => setRoleName(e.target.value)}
              placeholder="e.g. Campaign Inspector"
              required
              className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/40 transition-colors"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-foreground">
              Permission Catalog Checklist ({permissionCatalog.length} Items)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
              {permissionCatalog.map((perm) => {
                const isChecked = selectedPermissions.includes(perm);
                return (
                  <button
                    type="button"
                    key={perm}
                    onClick={() => togglePermission(perm)}
                    className={`flex items-start gap-2 p-2.5 rounded-xl border text-left transition-all ${
                      isChecked
                        ? 'border-primary bg-primary/10 text-primary font-bold shadow-xs'
                        : 'border-border bg-background hover:bg-muted/40 text-foreground'
                    }`}
                  >
                    <input type="checkbox" checked={isChecked} readOnly className="mt-0.5 rounded border-border" />
                    <div>
                      <span className="font-bold text-xs block">{formatPermissionLabel(perm)}</span>
                      <span className="text-[10px] text-muted-foreground font-mono">{perm}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)} className="font-bold text-xs">
              Cancel
            </Button>
            <Button type="submit" disabled={createRole.isPending} className="font-bold text-xs">
              {createRole.isPending ? 'Creating...' : 'Create Role'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Role Modal */}
      <Modal
        isOpen={!!editingRole}
        onClose={() => setEditingRole(null)}
        title={`Edit Permissions: ${editingRole?.name}`}
        description="Select or deselect permissions to update this role's access scope."
      >
        <form onSubmit={handleEditSubmit} className="space-y-4 pt-2">
          {errorMsg && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs font-bold text-rose-600 dark:text-rose-400">
              {errorMsg}
            </div>
          )}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-foreground">
              Permission Catalog Checklist
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
              {permissionCatalog.map((perm) => {
                const isChecked = selectedPermissions.includes(perm);
                return (
                  <button
                    type="button"
                    key={perm}
                    onClick={() => togglePermission(perm)}
                    className={`flex items-start gap-2 p-2.5 rounded-xl border text-left transition-all ${
                      isChecked
                        ? 'border-primary bg-primary/10 text-primary font-bold shadow-xs'
                        : 'border-border bg-background hover:bg-muted/40 text-foreground'
                    }`}
                  >
                    <input type="checkbox" checked={isChecked} readOnly className="mt-0.5 rounded border-border" />
                    <div>
                      <span className="font-bold text-xs block">{formatPermissionLabel(perm)}</span>
                      <span className="text-[10px] text-muted-foreground font-mono">{perm}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" onClick={() => setEditingRole(null)} className="font-bold text-xs">
              Cancel
            </Button>
            <Button type="submit" disabled={updateRolePermissions.isPending} className="font-bold text-xs">
              {updateRolePermissions.isPending ? 'Saving...' : 'Save Permissions'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

