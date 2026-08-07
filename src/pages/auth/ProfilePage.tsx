import React, { useState } from 'react';
import { ShieldCheck, KeyRound, Smartphone, Trash2, CheckCircle2, Lock, Copy, Check } from 'lucide-react';
import { useAdminStore } from '@/stores/useAdminStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/Modal';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { formatDateTime } from '@/lib/formatters';

export function ProfilePage() {
  const currentAdmin = useAdminStore((s) => s.currentAdmin);
  const toggle2FA = useAdminStore((s) => s.toggle2FA);
  const apiTokens = useAdminStore((s) => s.apiTokens);
  const revokeApiToken = useAdminStore((s) => s.revokeApiToken);

  const [is2FAModalOpen, setIs2FAModalOpen] = useState(false);
  const [isDisableModalOpen, setIsDisableModalOpen] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [reAuthPassword, setReAuthPassword] = useState('');
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const secret = currentAdmin?.two_factor_secret || 'JBSWY3DPEHPK3PXP';

  const handleCopySecret = () => {
    navigator.clipboard.writeText(secret);
    setCopiedSecret(true);
    setTimeout(() => setCopiedSecret(false), 2000);
  };

  const handleConfirm2FA = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (otpCode.length < 6) {
      setErrorMsg('Please enter a valid 6-digit code from your authenticator app.');
      return;
    }
    toggle2FA(true);
    setIs2FAModalOpen(false);
    setOtpCode('');
  };

  const handleDisable2FA = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!reAuthPassword) {
      setErrorMsg('Password re-entry is required to disable 2FA security.');
      return;
    }
    toggle2FA(false);
    setIsDisableModalOpen(false);
    setReAuthPassword('');
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Admin Account & Security</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your Super Admin credentials, 2-Factor Authentication, and active API session tokens.
        </p>
      </div>

      {/* Account Info Card */}
      <div className="rounded-2xl border bg-card p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary font-bold text-xl">
              {currentAdmin?.name.charAt(0)}
            </div>
            <div>
              <h2 className="text-lg font-bold text-foreground">{currentAdmin?.name}</h2>
              <p className="text-xs text-muted-foreground">{currentAdmin?.email}</p>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="primary">{currentAdmin?.role.name}</Badge>
                <span className="text-[11px] text-muted-foreground">
                  Member since {formatDateTime(currentAdmin?.created_at)}
                </span>
              </div>
            </div>
          </div>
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
          {currentAdmin?.two_factor_enabled ? (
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
              {currentAdmin?.two_factor_enabled
                ? 'Your account is secured with 2-Factor Authentication. Disabling requires password re-entry.'
                : 'Enable 2FA to enforce 6-digit TOTP verification on every admin login.'}
            </p>
          </div>
          {currentAdmin?.two_factor_enabled ? (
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
          <Badge variant="outline">{apiTokens.length} Active Sessions</Badge>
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
            {apiTokens.map((token) => (
              <TableRow key={token.id}>
                <TableCell className="font-semibold text-foreground flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-primary" />
                  {token.name}
                </TableCell>
                <TableCell>
                  {token.is_current ? (
                    <Badge variant="primary">Current Session</Badge>
                  ) : (
                    <Badge variant="outline">Active Token</Badge>
                  )}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {formatDateTime(token.last_used_at)}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {formatDateTime(token.expires_at)}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={token.is_current}
                    onClick={() => revokeApiToken(token.id)}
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
        <form onSubmit={handleConfirm2FA} className="space-y-4 pt-2">
          {errorMsg && (
            <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-600">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-col items-center justify-center p-4 border rounded-xl bg-muted/20">
            {/* Mock QR Code Graphic */}
            <div className="w-40 h-40 bg-foreground p-3 rounded-lg flex items-center justify-center shadow-inner">
              <div className="w-full h-full bg-background p-2 rounded grid grid-cols-6 gap-1">
                {Array.from({ length: 36 }).map((_, i) => (
                  <div
                    key={i}
                    className={`rounded-xs ${i % 2 === 0 ? 'bg-foreground' : 'bg-transparent'}`}
                  />
                ))}
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-foreground bg-muted px-3 py-1 rounded">
                {secret}
              </span>
              <Button type="button" variant="outline" size="sm" onClick={handleCopySecret} className="h-7 text-xs">
                {copiedSecret ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              </Button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Enter 6-Digit Code from Authenticator
            </label>
            <input
              type="text"
              maxLength={6}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
              placeholder="123456"
              className="w-full rounded-lg border bg-background px-3 py-2 text-center text-lg font-mono font-bold tracking-widest focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button type="button" variant="outline" onClick={() => setIs2FAModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Verify & Enable 2FA</Button>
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
                className="w-full rounded-lg border bg-background pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button type="button" variant="outline" onClick={() => setIsDisableModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive">
              Disable 2FA
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
