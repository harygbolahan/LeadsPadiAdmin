import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, KeyRound, ArrowRight, Lock, Mail, AlertCircle, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
    <div className="flex min-h-screen bg-background">
      {/* ── Left branding panel (desktop only) ── */}
      <div className="hidden lg:flex lg:w-[42%] xl:w-[46%] relative flex-col justify-between p-12 overflow-hidden"
        style={{ background: 'linear-gradient(145deg, #1a1136 0%, #2d1f6e 50%, #111827 100%)' }}
      >
        {/* Background decoration */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full opacity-20"
            style={{ background: 'radial-gradient(circle, #5C4FCB 0%, transparent 70%)' }} />
          <div className="absolute bottom-0 right-0 h-80 w-80 rounded-full opacity-15"
            style={{ background: 'radial-gradient(circle, #818CF8 0%, transparent 70%)' }} />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[500px] w-[500px] rounded-full opacity-5 border border-white" />
        </div>

        {/* Logo */}
        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-white font-extrabold text-lg shadow-lg">
            C
          </div>
          <div>
            <p className="text-white font-bold text-lg leading-tight tracking-tight">CampaignHQ</p>
            <p className="text-white/40 text-[11px] font-semibold uppercase tracking-widest">Admin Console</p>
          </div>
        </div>

        {/* Center copy */}
        <div className="relative space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs text-white/60 font-medium">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Secure Admin Access
          </div>
          <h2 className="text-4xl font-extrabold text-white leading-tight tracking-tight">
            Command your<br />
            <span style={{ color: '#818CF8' }}>campaign platform</span><br />
            with confidence.
          </h2>
          <p className="text-white/50 text-sm leading-relaxed max-w-xs">
            The CampaignHQ Admin Console gives you full visibility and control over campaigns, advertisers, finances, and platform health.
          </p>

          {/* Feature pills */}
          <div className="flex flex-wrap gap-2 pt-2">
            {['Campaign Moderation', 'Financial Reports', 'Role Management', 'Audit Logs'].map((f) => (
              <span key={f} className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/60 font-medium">
                {f}
              </span>
            ))}
          </div>
        </div>

        {/* Footer */}
        <p className="relative text-xs text-white/25 font-medium">
          © {new Date().getFullYear()} CampaignHQ. All rights reserved.
        </p>
      </div>

      {/* ── Right form panel ── */}
      <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-7">
          {/* Mobile brand mark */}
          <div className="flex items-center gap-3 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white font-extrabold text-base shadow-md">
              C
            </div>
            <div>
              <p className="font-bold text-foreground text-sm leading-tight">CampaignHQ</p>
              <p className="text-muted-foreground text-[10px] font-semibold uppercase tracking-widest">Admin Console</p>
            </div>
          </div>

          {/* Heading */}
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              {step === 'credentials' ? 'Welcome back' : 'Two-factor auth'}
            </h1>
            <p className="text-sm text-muted-foreground mt-1.5">
              {step === 'credentials'
                ? 'Sign in to your admin account to continue.'
                : `Enter your authenticator code for ${email}.`}
            </p>
          </div>

          {/* Error alert */}
          {error && (
            <div className="flex items-start gap-3 rounded-xl border border-rose-500/20 bg-rose-500/8 p-4 text-sm text-rose-600 dark:text-rose-400">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* ── Credentials form ── */}
          {step === 'credentials' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-5">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-foreground">
                  Admin Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@campaignhq.ng"
                    required
                    autoComplete="username"
                    className="w-full h-11 rounded-xl border border-border bg-background pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-foreground">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    className="w-full h-11 rounded-xl border border-border bg-background pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors"
                  />
                </div>
              </div>

              <Button type="submit" disabled={isLoading} className="w-full h-11 rounded-xl gap-2 font-semibold text-sm mt-2">
                {isLoading ? 'Verifying credentials…' : 'Sign In to Admin Console'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          ) : (
            /* ── 2FA form ── */
            <form onSubmit={handle2FASubmit} className="space-y-5 animate-in fade-in zoom-in-95">
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-center space-y-1">
                <p className="text-xs font-bold text-primary uppercase tracking-wider">2FA Required</p>
                <p className="text-xs text-muted-foreground">
                  Open your authenticator app and enter the 6-digit code.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-foreground">
                  Authenticator Code
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input
                    type="text"
                    maxLength={6}
                    value={twoFactorCode}
                    onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="000000"
                    autoFocus
                    required
                    className="w-full h-11 rounded-xl border border-border bg-background pl-10 pr-4 text-center text-xl tracking-[0.5em] font-bold font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors"
                  />
                </div>
              </div>

              <Button type="submit" disabled={isLoading} className="w-full h-11 rounded-xl gap-2 font-semibold text-sm">
                {isLoading ? 'Confirming code…' : 'Verify & Enter Console'}
                <ShieldCheck className="h-4 w-4" />
              </Button>

              <button
                type="button"
                onClick={() => setStep('credentials')}
                className="w-full text-center text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                ← Back to password login
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
