import React, { useState } from 'react';
import { ShieldCheck, KeyRound, Smartphone, Trash2, CheckCircle2, Lock } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { useSessions, useRevokeSession, useDisableTwoFactor, useChangePassword } from '@/hooks/api/useAuth';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/Modal';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { TwoFactorEnrollment } from '@/components/auth/TwoFactorEnrollment';
import { formatDateTime } from '@/lib/formatters';
import { ApiError } from '@/lib/apiClient';

export function ProfilePage() {
  const admin = useAuthStore((s) => s.admin);
  const setAdmin = useAuthStore((s) => s.setAdmin);
  const { data: sessions = [], isLoading: sessionsLoading } = useSessions();
  const revokeSession = useRevokeSession();
  const disableTwoFactor = useDisableTwoFactor();

  const [is2FAModalOpen, setIs2FAModalOpen] = useState(false);
  const [isDisableModalOpen, setIsDisableModalOpen] = useState(false);
  const [reAuthPassword, setReAuthPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const changePassword = useChangePassword();
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const handleEnableComplete = () => {
    if (admin) setAdmin({ ...admin, two_factor_enabled: true });
    setIs2FAModalOpen(false);
  };

  const openPasswordModal = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError('');
    setIsPasswordModalOpen(true);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    if (newPassword !== confirmPassword) {
      setPasswordError('The new passwords do not match.');
      return;
    }
    try {
      await changePassword.mutateAsync({
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      });
      setIsPasswordModalOpen(false);
    } catch (err) {
      setPasswordError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  const handleDisable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!reAuthPassword) {
      setErrorMsg('Password re-entry is required to disable 2FA security.');
      return;
    }
    try {
      await disableTwoFactor.mutateAsync(reAuthPassword);
      if (admin) setAdmin({ ...admin, two_factor_enabled: false });
      setIsDisableModalOpen(false);
      setReAuthPassword('');
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Admin Account & Security</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your admin credentials, 2-Factor Authentication, and active API session tokens.
        </p>
      </div>

      {/* Account Info Card */}
      <div className="rounded-2xl border bg-card p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary font-bold text-xl">
              {admin?.name.charAt(0)}
            </div>
            <div>
              <h2 className="text-lg font-bold text-foreground">{admin?.name}</h2>
              <p className="text-xs text-muted-foreground">{admin?.email}</p>
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                {admin?.roles.map((role) => (
                  <Badge key={role} variant="primary">{role}</Badge>
                ))}
                <span className="text-[11px] text-muted-foreground">
                  Member since {formatDateTime(admin?.created_at)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Password Section */}
      <div className="rounded-2xl border bg-card p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-foreground">Password</h3>
              <p className="text-xs text-muted-foreground">
                Signed in with a temporary password? Replace it with one only you know.
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={openPasswordModal} className="gap-2 shrink-0">
            <KeyRound className="h-4 w-4" />
            Change Password
          </Button>
        </div>
      </div>

      {/* 2FA Security Section */}
      <div className="rounded-2xl border bg-card p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-foreground">Two-Factor Authentication (2FA)</h3>
              <p className="text-xs text-muted-foreground">
                Protects your admin account with TOTP authenticator app tokens.
              </p>
            </div>
          </div>
          {admin?.two_factor_enabled ? (
            <Badge variant="success" className="gap-1 py-1 px-3">
              <CheckCircle2 className="h-3.5 w-3.5" /> Enabled
            </Badge>
          ) : (
            <Badge variant="warning" className="py-1 px-3">
              Disabled
            </Badge>
          )}
        </div>

        <div className="rounded-xl border border-muted bg-muted/30 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="text-xs text-muted-foreground space-y-1">
            <p>
              {admin?.two_factor_enabled
                ? 'Your account is secured with 2-Factor Authentication. Disabling requires password re-entry.'
                : 'Enable 2FA to enforce 6-digit TOTP verification on every admin login.'}
            </p>
          </div>
          {admin?.two_factor_enabled ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsDisableModalOpen(true)}
              className="text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 border-rose-500/30 shrink-0"
            >
              Disable 2FA Security
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={() => setIs2FAModalOpen(true)}
              className="gap-2 shrink-0"
            >
              <Smartphone className="h-4 w-4" />
              Setup Two-Factor Authentication
            </Button>
          )}
        </div>
      </div>

      {/* Active API Sessions List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-foreground">Active API Tokens & Sessions</h3>
            <p className="text-xs text-muted-foreground">
              Manage Sanctum API tokens issued to your admin account.
            </p>
          </div>
          <Badge variant="outline">{sessions.length} Active Sessions</Badge>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Session Token Name</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Last Used At</TableHead>
              <TableHead>Expires At</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sessionsLoading && (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-xs text-muted-foreground py-6">
                  Loading sessions...
                </TableCell>
              </TableRow>
            )}
            {sessions.map((session) => (
              <TableRow key={session.id}>
                <TableCell className="font-semibold text-foreground flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-primary" />
                  {session.name}
                </TableCell>
                <TableCell>
                  {session.current ? (
                    <Badge variant="primary">Current Session</Badge>
                  ) : (
                    <Badge variant="outline">Active Token</Badge>
                  )}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {formatDateTime(session.last_used_at)}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {formatDateTime(session.expires_at)}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={session.current || revokeSession.isPending}
                    onClick={() => revokeSession.mutate(session.id)}
                    className="h-8 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 gap-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Revoke Token
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Enable 2FA Modal */}
      <Modal
        isOpen={is2FAModalOpen}
        onClose={() => setIs2FAModalOpen(false)}
        title="Setup Two-Factor Authentication"
        description="Scan the QR code or copy the secret key into your TOTP Authenticator app."
      >
        <TwoFactorEnrollment onComplete={handleEnableComplete} onCancel={() => setIs2FAModalOpen(false)} />
      </Modal>

      {/* Change Password Modal */}
      <Modal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
        title="Change Password"
        description="Your other sessions will be signed out. This device stays signed in."
      >
        <form onSubmit={handleChangePassword} className="space-y-4 pt-2">
          {passwordError && (
            <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-600">
              {passwordError}
            </div>
          )}

          {[
            { label: 'Current Password', value: currentPassword, set: setCurrentPassword, autoComplete: 'current-password' },
            { label: 'New Password', value: newPassword, set: setNewPassword, autoComplete: 'new-password' },
            { label: 'Confirm New Password', value: confirmPassword, set: setConfirmPassword, autoComplete: 'new-password' },
          ].map((field) => (
            <div key={field.label}>
              <label className="block text-xs font-semibold text-foreground mb-1">{field.label}</label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <input
                  type="password"
                  value={field.value}
                  onChange={(e) => field.set(e.target.value)}
                  required
                  minLength={field.autoComplete === 'new-password' ? 8 : undefined}
                  autoComplete={field.autoComplete}
                  className="w-full rounded-lg border bg-background pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
          ))}
          <p className="text-[11px] text-muted-foreground">At least 8 characters.</p>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button type="button" variant="outline" onClick={() => setIsPasswordModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={changePassword.isPending}>
              {changePassword.isPending ? 'Saving...' : 'Change Password'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Disable 2FA Modal */}
      <Modal
        isOpen={isDisableModalOpen}
        onClose={() => setIsDisableModalOpen(false)}
        title="Disable Two-Factor Authentication"
        description="Re-enter your admin account password to confirm disabling 2FA security."
      >
        <form onSubmit={handleDisable2FA} className="space-y-4 pt-2">
          {errorMsg && (
            <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-600">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Current Password Re-entry
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <input
                type="password"
                value={reAuthPassword}
                onChange={(e) => setReAuthPassword(e.target.value)}
                placeholder="Enter password"
                required
                autoComplete="current-password"
                className="w-full rounded-lg border bg-background pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button type="button" variant="outline" onClick={() => setIsDisableModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={disableTwoFactor.isPending}>
              {disableTwoFactor.isPending ? 'Disabling...' : 'Disable 2FA'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
