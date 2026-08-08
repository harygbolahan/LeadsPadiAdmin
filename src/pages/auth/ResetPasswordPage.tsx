import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Lock, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useResetPassword } from '@/hooks/api/useAuth';
import { ApiError } from '@/lib/apiClient';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const email = searchParams.get('email');

  const resetPassword = useResetPassword();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [expired, setExpired] = useState(false);
  const [success, setSuccess] = useState(false);

  const linkInvalid = !token || !email;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setExpired(false);
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    try {
      await resetPassword.mutateAsync({
        token: token!,
        email: email!,
        password,
        password_confirmation: confirmPassword,
      });
      setSuccess(true);
    } catch (err) {
      if (err instanceof ApiError && (err.errorCode === 'LINK_EXPIRED' || err.status === 410)) {
        setExpired(true);
      } else {
        const firstFieldError = err instanceof ApiError && err.errors && Object.values(err.errors)[0]?.[0];
        setError(firstFieldError || (err instanceof ApiError ? err.message : 'Something went wrong. Please try again.'));
      }
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <div className="w-full max-w-md space-y-6 rounded-2xl border bg-card p-8 shadow-xl">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground font-bold text-2xl shadow-lg mb-3">
            C
          </div>
          <h1 className="text-xl font-bold text-foreground">Set New Admin Password</h1>
          <p className="text-xs text-muted-foreground mt-1">
            Choose a strong new password for your admin account.
          </p>
        </div>

        {linkInvalid && !success ? (
          <div className="flex items-start gap-2 rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-400">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              This reset link is missing or malformed. Request a new one from the{' '}
              <Link to="/admin/forgot-password" className="underline">forgot password</Link> page.
            </span>
          </div>
        ) : expired ? (
          <div className="flex items-start gap-2 rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-400">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              This reset link has expired or was already used. Request a new one from the{' '}
              <Link to="/admin/forgot-password" className="underline">forgot password</Link> page.
            </span>
          </div>
        ) : (
          <>
            {error && (
              <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-400">
                {error}
              </div>
            )}

            {success ? (
              <div className="space-y-4 text-center">
                <div className="flex justify-center text-emerald-500">
                  <CheckCircle2 className="h-12 w-12" />
                </div>
                <h3 className="font-semibold text-foreground">Password Reset Complete</h3>
                <p className="text-xs text-muted-foreground">
                  Your password has been successfully updated. You can now log in with your new credentials.
                </p>
                <Button onClick={() => navigate('/admin/login')} className="w-full">
                  Proceed to Sign In
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">New Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      required
                      autoComplete="new-password"
                      className="w-full rounded-lg border bg-background pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">Confirm New Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-type password"
                      required
                      autoComplete="new-password"
                      className="w-full rounded-lg border bg-background pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>

                <Button type="submit" disabled={resetPassword.isPending} className="w-full h-10">
                  {resetPassword.isPending ? 'Updating Password...' : 'Reset Password'}
                </Button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
