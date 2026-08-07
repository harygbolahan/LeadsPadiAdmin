import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setSubmitted(true);
    }, 600);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <div className="w-full max-w-md space-y-6 rounded-2xl border bg-card p-8 shadow-xl">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground font-bold text-2xl shadow-lg mb-3">
            C
          </div>
          <h1 className="text-xl font-bold text-foreground">Forgot Admin Password</h1>
          <p className="text-xs text-muted-foreground mt-1">
            Enter your admin email to receive a password reset link token.
          </p>
        </div>

        {submitted ? (
          <div className="space-y-4 text-center">
            <div className="flex justify-center text-emerald-500">
              <CheckCircle2 className="h-12 w-12" />
            </div>
            <h3 className="font-semibold text-foreground">Reset Link Sent</h3>
            <p className="text-xs text-muted-foreground">
              If an active admin account exists for <strong>{email}</strong>, you will receive password reset instructions shortly.
            </p>
            <Link to="/admin/reset-password?token=mock_token_123">
              <Button className="w-full mt-2">Proceed to Reset Password Page (Demo)</Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@campaignhq.ng"
                  required
                  className="w-full rounded-lg border bg-background pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            <Button type="submit" disabled={isLoading} className="w-full h-10">
              {isLoading ? 'Sending Reset Token...' : 'Send Password Reset Token'}
            </Button>
          </form>
        )}

        <div className="text-center pt-2">
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-medium"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
