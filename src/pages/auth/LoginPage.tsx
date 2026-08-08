import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, KeyRound, ArrowRight, Lock, Mail, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/Badge';
import { useAuthStore } from '@/stores/authStore';
import { ApiError } from '@/lib/apiClient';

export function LoginPage() {
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [step, setStep] = useState<'credentials' | '2fa'>('credentials');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const result = await login({ email, password, device_name: 'Admin Console (Web)' });
      if (result.two_factor_setup_required) {
        navigate('/admin/two-factor-setup', { replace: true });
      } else {
        navigate('/admin/dashboard', { replace: true });
      }
    } catch (err) {
      if (err instanceof ApiError && err.errorCode === 'INVALID_TWO_FACTOR_CODE') {
        setStep('2fa');
      } else if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handle2FASubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (twoFactorCode.length !== 6) {
      setError('Please enter the 6-digit verification code from your authenticator app.');
      return;
    }
    setIsLoading(true);
    try {
      const result = await login({ email, password, totp_code: twoFactorCode, device_name: 'Admin Console (Web)' });
      if (result.two_factor_setup_required) {
        navigate('/admin/two-factor-setup', { replace: true });
      } else {
        navigate('/admin/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <div className="w-full max-w-md space-y-6 rounded-2xl border border-border bg-card p-8 shadow-xl">
        {/* Brand */}
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground font-bold text-2xl shadow-lg mb-3">
            C
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">CampaignHQ Admin</h1>
          <p className="text-xs text-muted-foreground mt-1">
            Isolated Super Admin Portal • Sanctum Guard Authentication
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-400">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {step === 'credentials' ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Admin Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@campaignhq.ng"
                  required
                  autoComplete="username"
                  className="w-full rounded-lg border bg-background pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-foreground">Password</label>
                <Link
                  to="/admin/forgot-password"
                  className="text-xs text-primary hover:underline font-medium"
                >
                  Forgot Password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="w-full rounded-lg border bg-background pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            <Button type="submit" disabled={isLoading} className="w-full h-10 gap-2">
              {isLoading ? 'Verifying Credentials...' : 'Sign In to Admin Console'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        ) : (
          <form onSubmit={handle2FASubmit} className="space-y-4 animate-in fade-in zoom-in-95">
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-center">
              <Badge variant="primary" className="mb-2">
                2FA Security Step Required
              </Badge>
              <p className="text-xs text-muted-foreground">
                Enter the 6-digit verification code from your authenticator app for{' '}
                <strong className="text-foreground">{email}</strong>.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                6-Digit Authenticator Code
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  maxLength={6}
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  autoFocus
                  required
                  className="w-full rounded-lg border bg-background pl-9 pr-3 py-2 text-center text-lg tracking-widest font-mono font-bold focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            <Button type="submit" disabled={isLoading} className="w-full h-10 gap-2">
              {isLoading ? 'Confirming 2FA Code...' : 'Verify & Enter Console'}
              <ShieldCheck className="h-4 w-4" />
            </Button>

            <button
              type="button"
              onClick={() => setStep('credentials')}
              className="w-full text-center text-xs text-muted-foreground hover:text-foreground underline"
            >
              ← Back to password login
            </button>
          </form>
        )}

        <div className="border-t pt-4 text-center text-[11px] text-muted-foreground">
          Protected System. Unauthorized access attempts are monitored and logged to audit trails.
        </div>
      </div>
    </div>
  );
}
