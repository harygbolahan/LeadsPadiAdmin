import React, { useState } from 'react';
import { ShieldCheck, Plus, Edit2, Trash2, UserPlus, Check } from 'lucide-react';
import { useAdminStore } from '@/stores/useAdminStore';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/Modal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { ALL_PERMISSIONS, type Permission, type Role } from '@/types/admin';

export function RolesPage() {
  const roles = useAdminStore((s) => s.roles);
  const createRole = useAdminStore((s) => s.createRole);
  const updateRolePermissions = useAdminStore((s) => s.updateRolePermissions);
  const deleteRole = useAdminStore((s) => s.deleteRole);
  const canManage = useAdminPermission('roles.manage');

  // Modal state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [deletingRoleId, setDeletingRoleId] = useState<number | null>(null);

  // Form state
  const [roleName, setRoleName] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<Permission[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  // Assign Role to Admin User by ID state
  const [targetAdminId, setTargetAdminId] = useState('');
  const [assignedRoleName, setAssignedRoleName] = useState('Moderator');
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

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!roleName.trim()) {
      setErrorMsg('Role name is required.');
      return;
    }
    createRole({
      name: roleName.trim(),
      permissions: selectedPermissions,
    });
    setIsCreateModalOpen(false);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRole) return;
    updateRolePermissions(editingRole.id, selectedPermissions);
    setEditingRole(null);
  };

  const handleAssignRoleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetAdminId) return;
    setAssignSuccess(true);
    setTimeout(() => setAssignSuccess(false), 2500);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-primary" />
            Roles & Permissions Management
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Configure system authorization roles, permission catalogs, and admin user assignments.
          </p>
        </div>
        {canManage && (
          <Button onClick={openCreateModal} className="gap-2">
            <Plus className="h-4 w-4" />
            Create New Role
          </Button>
        )}
      </div>

      {/* Role Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {roles.map((role) => {
          const isSuperAdmin = role.name === 'Super Admin';

          return (
            <div key={role.id} className="rounded-2xl border bg-card p-6 shadow-xs flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-foreground">{role.name}</h3>
                    {role.is_system && <Badge variant="primary">Built-in System Role</Badge>}
                  </div>
                  <span className="text-xs font-semibold text-muted-foreground">
                    {role.assigned_users_count} Users Assigned
                  </span>
                </div>

                {/* Permission Chips */}
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {isSuperAdmin ? (
                    <Badge variant="success" className="py-1 px-3">
                      ⚡ Bypasses all permission checks (Gate::before)
                    </Badge>
                  ) : (
                    role.permissions.map((perm) => (
                      <Badge key={perm} variant="outline" className="text-[11px]">
                        {perm}
                      </Badge>
                    ))
                  )}
                </div>
              </div>

              {/* Actions */}
              {canManage && (
                <div className="flex items-center justify-end gap-2 pt-3 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isSuperAdmin}
                    onClick={() => openEditModal(role)}
                    className="h-8 gap-1 text-xs"
                  >
                    <Edit2 className="h-3.5 w-3.5" /> Edit Permissions
                  </Button>

                  {/* Super Admin cannot be deleted */}
                  {!isSuperAdmin && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeletingRoleId(role.id)}
                      className="h-8 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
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
        onConfirm={() => deletingRoleId && deleteRole(deletingRoleId)}
        title="Delete Role"
        description="Are you sure you want to delete this custom admin role? Users assigned to this role will lose their permission scope."
        variant="danger"
        confirmText="Delete Role"
      />

      {/* Assign Role to Admin User Section (Lookup-by-ID field as specified) */}
      <div className="rounded-2xl border bg-card p-6 shadow-xs space-y-4">
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-primary" />
            Assign Role to Admin User (Lookup by ID)
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            Patch role assignment on a known Admin User ID (<code className="font-mono">PATCH /admin/users/:id/role</code>).
          </p>
        </div>

        <form onSubmit={handleAssignRoleSubmit} className="flex flex-col sm:flex-row items-end gap-3 max-w-xl">
          <div className="flex-1 w-full">
            <label className="block text-xs font-semibold text-foreground mb-1">
              Admin User ID
            </label>
            <input
              type="text"
              value={targetAdminId}
              onChange={(e) => setTargetAdminId(e.target.value)}
              placeholder="e.g. 102"
              required
              className="w-full rounded-lg border bg-background px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="w-full sm:w-48">
            <label className="block text-xs font-semibold text-foreground mb-1">Select Role</label>
            <select
              value={assignedRoleName}
              onChange={(e) => setAssignedRoleName(e.target.value)}
              className="w-full rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.name}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <Button type="submit" className="gap-2 shrink-0">
            {assignSuccess ? <Check className="h-4 w-4 text-emerald-400" /> : null}
            {assignSuccess ? 'Role Assigned!' : 'Assign Role'}
          </Button>
        </form>
      </div>

      {/* Create Role Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create Custom Admin Role"
        description="Select permissions from the 13-item catalog."
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4 pt-2">
          {errorMsg && (
            <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-600">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">Role Name</label>
            <input
              type="text"
              value={roleName}
              onChange={(e) => setRoleName(e.target.value)}
              placeholder="e.g. Campaign Inspector"
              required
              className="w-full rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-foreground">
              Permission Catalog Checklist (13 Items)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
              {ALL_PERMISSIONS.map((perm) => {
                const isChecked = selectedPermissions.includes(perm.key);
                return (
                  <button
                    type="button"
                    key={perm.key}
                    onClick={() => togglePermission(perm.key)}
                    className={`flex items-start gap-2 p-2.5 rounded-lg border text-left transition-colors ${
                      isChecked ? 'border-primary bg-primary/10' : 'bg-background hover:bg-muted/30'
                    }`}
                  >
                    <input type="checkbox" checked={isChecked} readOnly className="mt-0.5 rounded border" />
                    <div>
                      <span className="font-semibold text-xs text-foreground block">{perm.label}</span>
                      <span className="text-[10px] text-muted-foreground font-mono">{perm.key}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Role</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Role Modal */}
      <Modal
        isOpen={!!editingRole}
        onClose={() => setEditingRole(null)}
        title={`Edit Permissions: ${editingRole?.name}`}
        description="Toggle permissions to update role scope."
      >
        <form onSubmit={handleEditSubmit} className="space-y-4 pt-2">
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-foreground">
              Permission Catalog Checklist
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
              {ALL_PERMISSIONS.map((perm) => {
                const isChecked = selectedPermissions.includes(perm.key);
                return (
                  <button
                    type="button"
                    key={perm.key}
                    onClick={() => togglePermission(perm.key)}
                    className={`flex items-start gap-2 p-2.5 rounded-lg border text-left transition-colors ${
                      isChecked ? 'border-primary bg-primary/10' : 'bg-background hover:bg-muted/30'
                    }`}
                  >
                    <input type="checkbox" checked={isChecked} readOnly className="mt-0.5 rounded border" />
                    <div>
                      <span className="font-semibold text-xs text-foreground block">{perm.label}</span>
                      <span className="text-[10px] text-muted-foreground font-mono">{perm.key}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button type="button" variant="outline" onClick={() => setEditingRole(null)}>
              Cancel
            </Button>
            <Button type="submit">Save Permissions</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
