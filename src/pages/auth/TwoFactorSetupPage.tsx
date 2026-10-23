import { useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { TwoFactorEnrollment } from '@/components/auth/TwoFactorEnrollment';
import { useAuthStore } from '@/stores/authStore';
import { BrandMark } from '@/components/layout/BrandMark';

export function TwoFactorSetupPage() {
  const navigate = useNavigate();
  const setAdmin = useAuthStore((s) => s.setAdmin);
  const admin = useAuthStore((s) => s.admin);

  const handleComplete = () => {
    if (admin) setAdmin({ ...admin, two_factor_enabled: true });
    useAuthStore.setState({ twoFactorSetupRequired: false });
    navigate('/admin/dashboard', { replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <div className="w-full max-w-md space-y-6 rounded-2xl border border-border bg-card p-8 shadow-xl">
        <div className="flex flex-col items-center text-center">
          <BrandMark className="mb-3 h-12 w-12 drop-shadow-lg" />
          <h1 className="text-xl font-bold text-foreground">Two-Factor Authentication Required</h1>
          <Badge variant="warning" className="mt-3 gap-1">
            <ShieldAlert className="h-3.5 w-3.5" />
            Platform policy requires 2FA for admin accounts
          </Badge>
          <p className="text-xs text-muted-foreground mt-3">
            Scan the QR code with your authenticator app and confirm a code to continue into the console.
          </p>
        </div>

        <TwoFactorEnrollment onComplete={handleComplete} />
      </div>
    </div>
  );
}
