import React, { useState } from 'react';
import { Wallet, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { useConfirmFunding, useRejectFunding } from '@/hooks/api/useWallets';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { formatNaira, formatDateTime } from '@/lib/formatters';
import { ApiError } from '@/lib/apiClient';
import type { WalletFunding } from '@/types/admin';

export function WalletFundingsPage() {
  const canAdjust = useAdminPermission('wallets.adjust');
  const confirmFunding = useConfirmFunding();
  const rejectFunding = useRejectFunding();

  const [lookupUuid, setLookupUuid] = useState('');
  const [result, setResult] = useState<WalletFunding | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleConfirm = async () => {
    setErrorMsg('');
    try {
      setResult(await confirmFunding.mutateAsync(lookupUuid.trim()));
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  const handleReject = async () => {
    setErrorMsg('');
    try {
      setResult(await rejectFunding.mutateAsync(lookupUuid.trim()));
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Wallet className="h-6 w-6 text-primary" />
          Wallet Funding Confirmation
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manually confirm or reject a pending bank-transfer wallet funding by its reference UUID.
        </p>
      </div>

      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3 text-xs text-amber-700 dark:text-amber-300">
        <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
        <div>
          <strong className="block">No list endpoint exists for pending fundings.</strong>
          The admin API only exposes confirm/reject actions on a known funding UUID, not a queue you can browse — get
          the UUID from the advertiser's support ticket, funding reference, or another source, then act on it here.
        </div>
      </div>

      {canAdjust ? (
        <div className="rounded-2xl border bg-card p-6 shadow-xs space-y-4 max-w-xl">
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">Funding UUID</label>
            <input
              type="text"
              value={lookupUuid}
              onChange={(e) => setLookupUuid(e.target.value)}
              placeholder="e.g. 9c7e2b40-4444-4444-8888-dddddddddddd"
              className="w-full rounded-lg border bg-background px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-600">{errorMsg}</div>
          )}

          <div className="flex items-center gap-2">
            <Button
              onClick={handleConfirm}
              disabled={!lookupUuid.trim() || confirmFunding.isPending}
              className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <CheckCircle2 className="h-4 w-4" />
              Confirm Funding
            </Button>
            <Button
              variant="outline"
              onClick={handleReject}
              disabled={!lookupUuid.trim() || rejectFunding.isPending}
              className="gap-1.5 border-rose-500/30 text-rose-600 hover:bg-rose-500/10"
            >
              <XCircle className="h-4 w-4" />
              Reject Funding
            </Button>
          </div>

          {result && (
            <div className="rounded-xl border bg-muted/20 p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-foreground">{result.uuid}</span>
                <Badge variant={result.status === 'completed' ? 'success' : result.status === 'failed' ? 'destructive' : 'warning'}>
                  {result.status}
                </Badge>
              </div>
              <div className="text-muted-foreground">
                Gross: {formatNaira(result.gross_amount_cents)} • Net: {formatNaira(result.net_amount_cents)} • Fee:{' '}
                {formatNaira(result.fee_amount_cents)}
              </div>
              <div className="text-muted-foreground">
                {result.completed_at ? `Completed ${formatDateTime(result.completed_at)}` : `Created ${formatDateTime(result.created_at)}`}
              </div>
            </div>
          )}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">You don't have permission to confirm or reject fundings.</p>
      )}
    </div>
  );
}
