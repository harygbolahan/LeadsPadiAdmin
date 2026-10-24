import React, { useState } from 'react';
import { UserPlus, Users, Copy, Check, RefreshCw, Power } from 'lucide-react';
import { useAdminTeam, useCreateAdminUser, useUpdateAdminStatus, useAssignAdminRole } from '@/hooks/api/useRoles';
import { useAuthStore, type AdminUser } from '@/stores/authStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/Modal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { ApiError } from '@/lib/apiClient';
import type { Role } from '@/types/admin';

const inputClass =
  'w-full rounded-xl border border-input bg-background px-3.5 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/40 transition-colors';

function generateTempPassword(): string {
  // No look-alike characters (0/O, 1/l/I) so it can be read out or retyped safely.
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint32Array(12));
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

interface CreatedCredentials {
  name: string;
  email: string;
  password: string;
  role: string;
}

export function TeamMembersSection({ roles }: { roles: Role[] }) {
  const currentAdminId = useAuthStore((state) => state.admin?.id);
  const { data: team = [], isLoading } = useAdminTeam();
  const createAdmin = useCreateAdminUser();
  const updateStatus = useUpdateAdminStatus();
  const assignRole = useAssignAdminRole();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');
  const [created, setCreated] = useState<CreatedCredentials | null>(null);
  const [copied, setCopied] = useState(false);
  const [deactivating, setDeactivating] = useState<AdminUser | null>(null);

  const openAddModal = () => {
    setName('');
    setEmail('');
    setRole('');
    setPassword(generateTempPassword());
    setFormError('');
    setCreated(null);
    setCopied(false);
    setIsAddOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    try {
      const admin = await createAdmin.mutateAsync({ name: name.trim(), email: email.trim(), password, role });
      setCreated({ name: admin.name, email: admin.email, password, role });
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  const copyCredentials = () => {
    if (!created) return;
    navigator.clipboard.writeText(
      `LeadsPadi admin access\nSign in: ${window.location.origin}/admin/login\nEmail: ${created.email}\nTemporary password: ${created.password}`,
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-6 border-b border-border">
        <div>
          <h2 className="text-lg font-black text-foreground flex items-center gap-2 tracking-tight">
            <Users className="h-5 w-5 text-primary" />
            Team Members
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            People who can sign in to this admin console. Admin logins are separate from advertiser accounts.
          </p>
        </div>
        <Button onClick={openAddModal} className="gap-2 font-bold shadow-xs shrink-0">
          <UserPlus className="h-4 w-4" />
          Add Team Member
        </Button>
      </div>

      <div className="divide-y divide-border">
        {isLoading ? (
          <p className="p-6 text-xs text-muted-foreground">Loading team…</p>
        ) : (
          team.map((member) => {
            const isSelf = member.id === currentAdminId;
            const memberRole = member.roles[0] ?? '';

            return (
              <div key={member.id} className="flex flex-col sm:flex-row sm:items-center gap-3 px-6 py-4">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary text-xs font-black border border-primary/20">
                    {initials(member.name)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-foreground truncate">{member.name}</span>
                      {isSelf && <Badge variant="primary" className="text-[10px] px-2 py-0">You</Badge>}
                      {!member.is_active && <Badge variant="destructive" className="text-[10px] px-2 py-0">Deactivated</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{member.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={memberRole}
                    disabled={isSelf || assignRole.isPending}
                    title={isSelf ? 'You cannot change your own role' : undefined}
                    onChange={(e) => assignRole.mutate({ adminUserId: member.id, role: e.target.value })}
                    className="w-full sm:w-40 rounded-xl border border-input bg-background px-3 py-2 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-colors disabled:opacity-60"
                  >
                    {!memberRole && <option value="" disabled>No role</option>}
                    {roles.map((r) => (
                      <option key={r.id} value={r.name}>
                        {r.name}
                      </option>
                    ))}
                  </select>

                  {!isSelf &&
                    (member.is_active ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeactivating(member)}
                        className="h-9 gap-1.5 font-bold text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 shrink-0"
                      >
                        <Power className="h-3.5 w-3.5" /> Deactivate
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={updateStatus.isPending}
                        onClick={() => updateStatus.mutate({ adminUserId: member.id, isActive: true })}
                        className="h-9 gap-1.5 font-bold text-xs shrink-0"
                      >
                        <Power className="h-3.5 w-3.5 text-emerald-500" /> Reactivate
                      </Button>
                    ))}
                </div>
              </div>
            );
          })
        )}
      </div>

      <ConfirmModal
        isOpen={!!deactivating}
        onClose={() => setDeactivating(null)}
        onConfirm={() => deactivating && updateStatus.mutate({ adminUserId: deactivating.id, isActive: false })}
        title="Deactivate Team Member"
        description={`${deactivating?.name ?? 'This team member'} will be signed out everywhere and won't be able to sign in until reactivated.`}
        variant="danger"
        confirmText="Deactivate"
      />

      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title={created ? 'Team Member Added' : 'Add Team Member'}
        description={
          created
            ? 'Share these sign-in details with them. The password is not shown again; they can change it from their profile after signing in.'
            : 'Creates an admin login for this console. They sign in with the email and temporary password below.'
        }
      >
        {created ? (
          <div className="space-y-4 pt-2">
            <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-2 text-xs">
              {[
                ['Sign-in page', `${window.location.origin}/admin/login`],
                ['Email', created.email],
                ['Temporary password', created.password],
                ['Role', created.role],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3">
                  <span className="font-semibold text-muted-foreground">{label}</span>
                  <span className="font-mono font-bold text-foreground break-all text-right">{value}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-border">
              <Button type="button" variant="outline" onClick={copyCredentials} className="gap-1.5 font-bold text-xs">
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy Details'}
              </Button>
              <Button type="button" onClick={() => setIsAddOpen(false)} className="font-bold text-xs">
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreate} className="space-y-4 pt-2">
            {formError && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs font-bold text-rose-600 dark:text-rose-400">
                {formError}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-foreground mb-1">Full Name</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Hussain Adeshina" required className={inputClass} />
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground mb-1">Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" required className={inputClass} />
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground mb-1">Role</label>
              <select value={role} onChange={(e) => setRole(e.target.value)} required className={`${inputClass} font-bold`}>
                <option value="" disabled>Choose a role...</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.name}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground mb-1">Temporary Password</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  required
                  className={`${inputClass} font-mono`}
                />
                <Button type="button" variant="outline" onClick={() => setPassword(generateTempPassword())} className="gap-1.5 font-bold text-xs shrink-0" title="Generate a new password">
                  <RefreshCw className="h-3.5 w-3.5" /> New
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">At least 8 characters.</p>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-border">
              <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)} className="font-bold text-xs">
                Cancel
              </Button>
              <Button type="submit" disabled={createAdmin.isPending} className="font-bold text-xs">
                {createAdmin.isPending ? 'Adding...' : 'Add Team Member'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
