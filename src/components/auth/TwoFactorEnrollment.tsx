import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Check, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useEnableTwoFactor, useConfirmTwoFactor } from '@/hooks/api/useAuth';
import { ApiError } from '@/lib/apiClient';

interface TwoFactorEnrollmentProps {
  onComplete: () => void;
  onCancel?: () => void;
}

export function TwoFactorEnrollment({ onComplete, onCancel }: TwoFactorEnrollmentProps) {
  const enableTwoFactor = useEnableTwoFactor();
  const confirmTwoFactor = useConfirmTwoFactor();

  const [qrDataUrl, setQrDataUrl] = useState('');
  const [secret, setSecret] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    enableTwoFactor
      .mutateAsync()
      .then(async (setup) => {
        setSecret(setup.secret);
        setRecoveryCodes(setup.recovery_codes);
        setQrDataUrl(await QRCode.toDataURL(setup.qr_code_url, { width: 200, margin: 1 }));
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Could not start 2FA setup.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCopySecret = () => {
    navigator.clipboard.writeText(secret);
    setCopiedSecret(true);
    setTimeout(() => setCopiedSecret(false), 2000);
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (code.length !== 6) {
      setError('Please enter the 6-digit code from your authenticator app.');
      return;
    }
    try {
      await confirmTwoFactor.mutateAsync(code);
      onComplete();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Invalid verification code.');
    }
  };

  return (
    <form onSubmit={handleConfirm} className="space-y-4 pt-2">
      {error && (
        <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-600">{error}</div>
      )}

      <div className="flex flex-col items-center justify-center p-4 border rounded-xl bg-muted/20">
        {qrDataUrl ? (
          <img src={qrDataUrl} alt="2FA QR code" className="h-40 w-40 rounded-lg shadow-inner" />
        ) : (
          <div className="h-40 w-40 animate-pulse rounded-lg bg-muted" />
        )}

        {secret && (
          <div className="mt-3 flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-foreground bg-muted px-3 py-1 rounded">{secret}</span>
            <Button type="button" variant="outline" size="sm" onClick={handleCopySecret} className="h-7 text-xs">
              {copiedSecret ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            </Button>
          </div>
        )}
      </div>

      {recoveryCodes.length > 0 && (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 space-y-2">
          <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
            Save these recovery codes — they will not be shown again.
          </p>
          <div className="grid grid-cols-2 gap-1 font-mono text-[11px] text-foreground">
            {recoveryCodes.map((rc) => (
              <span key={rc}>{rc}</span>
            ))}
          </div>
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold text-foreground mb-1">
          Enter 6-Digit Code from Authenticator
        </label>
        <input
          type="text"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          placeholder="123456"
          className="w-full rounded-lg border bg-background px-3 py-2 text-center text-lg font-mono font-bold tracking-widest focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      <div className="flex justify-end gap-2 pt-2 border-t">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={confirmTwoFactor.isPending} className="gap-2">
          <ShieldCheck className="h-4 w-4" />
          {confirmTwoFactor.isPending ? 'Verifying...' : 'Verify & Enable 2FA'}
        </Button>
      </div>
    </form>
  );
}
