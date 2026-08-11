import { useState, type FormEvent } from 'react';
import {
  Wallet,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  PlusCircle,
  Mail,
  Hash,
  Copy,
  Check,
  ShieldAlert,
  Info,
  ArrowRight,
} from 'lucide-react';
import { useConfirmFunding, useRejectFunding, useFundWalletByEmail } from '@/hooks/api/useWallets';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Tabs } from '@/components/ui/Tabs';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { formatNaira, formatDateTime, majorToCents } from '@/lib/formatters';
import { ApiError } from '@/lib/apiClient';
import type { Wallet as WalletType, WalletFunding } from '@/types/admin';

const QUICK_AMOUNTS = [5000, 10000, 25000, 50000, 100000, 250000];

export function WalletFundingsPage() {
  const canAdjust = useAdminPermission('wallets.adjust');
  const confirmFunding = useConfirmFunding();
  const rejectFunding = useRejectFunding();
  const fundByEmail = useFundWalletByEmail();

  // Tab state
  const [activeTab, setActiveTab] = useState<'direct' | 'bank'>('direct');

  // Bank transfer lookup state
  const [lookupUuid, setLookupUuid] = useState('');
  const [result, setResult] = useState<WalletFunding | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedUuid, setCopiedUuid] = useState(false);

  // Email funding state
  const [email, setEmail] = useState('');
  const [amountMajor, setAmountMajor] = useState<number>(10000);
  const [fundReason, setFundReason] = useState('');
  const [fundResult, setFundResult] = useState<WalletType | null>(null);
  const [fundErrorMsg, setFundErrorMsg] = useState('');

  // Confirmation modal states
  const [showFundConfirmModal, setShowFundConfirmModal] = useState(false);
  const [bankConfirmAction, setBankConfirmAction] = useState<'confirm' | 'reject' | null>(null);

  const handleConfirmBankFunding = async () => {
    setErrorMsg('');
    try {
      setResult(await confirmFunding.mutateAsync(lookupUuid.trim()));
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  const handleRejectBankFunding = async () => {
    setErrorMsg('');
    try {
      setResult(await rejectFunding.mutateAsync(lookupUuid.trim()));
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  const executeFundByEmail = async () => {
    setFundErrorMsg('');
    setFundResult(null);

    const trimmedEmail = email.trim();
    try {
      const wallet = await fundByEmail.mutateAsync({
        email: trimmedEmail,
        amount_cents: majorToCents(amountMajor),
        reason: fundReason.trim(),
      });
      setFundResult(wallet);
      setFundReason('');
    } catch (err) {
      setFundErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  const handleFundFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFundErrorMsg('');

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFundErrorMsg('Enter a valid email address.');
      return;
    }
    if (fundReason.trim().length < 10 || fundReason.trim().length > 500) {
      setFundErrorMsg('Mandatory funding reason must be between 10 and 500 characters.');
      return;
    }
    if (amountMajor <= 0) {
      setFundErrorMsg('Amount must be greater than zero.');
      return;
    }

    setShowFundConfirmModal(true);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedUuid(true);
    setTimeout(() => setCopiedUuid(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Wallet className="h-6 w-6" />
            </div>
            Wallet Funding 
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Directly fund a user's wallet by email.
          </p>
        </div>

        {canAdjust && (
          <div className="flex items-center gap-2 bg-muted/40 p-1 rounded-xl border border-border">
            <button
              onClick={() => setActiveTab('direct')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                activeTab === 'direct'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Direct Funding
            </button>
            {/* <button
              onClick={() => setActiveTab('bank')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                activeTab === 'bank'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Bank Transfer Verification
            </button> */}
          </div>
        )}
      </div>

      {!canAdjust ? (
        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-8 text-center space-y-3">
          <div className="mx-auto w-12 h-12 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h3 className="text-base font-semibold text-foreground">Access Restricted</h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            You do not have administrative permissions to adjust or fund wallets (<code className="font-mono text-xs">wallets.adjust</code>). Please contact a super admin if you need access.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          <div className="block">
            <Tabs
              tabs={[
                { id: 'direct', label: 'Fund Wallet by Email' },
                // { id: 'bank', label: 'Verify Bank Transfer Funding' },
              ]}
              activeTab={activeTab}
              onChange={(id) => setActiveTab(id as 'direct' | 'bank')}
              className="mb-6"
            />

            {/* Direct Email Funding Section */}
            {activeTab === 'direct' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 rounded-2xl border border-border bg-card p-6 shadow-xs space-y-5">
                  <div className="flex items-center justify-between border-b border-border pb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        <PlusCircle className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-foreground">Fund Wallet Directly</h2>
                        <p className="text-xs text-muted-foreground">Credit Naira funds directly into a user's wallet</p>
                      </div>
                    </div>
                  </div>

                  <form onSubmit={handleFundFormSubmit} className="space-y-5">
                    {/* User Email */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-foreground">
                        User Email Address <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="e.g. user@example.com"
                          required
                          className="w-full rounded-xl border border-input bg-background pl-9 pr-3 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                        />
                      </div>
                    </div>

                    {/* Amount Input */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-semibold text-foreground">
                          Funding Amount (Naira ₦) <span className="text-rose-500">*</span>
                        </label>
                        {amountMajor > 0 && (
                          <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                            Formatted: {formatNaira(majorToCents(amountMajor))}
                          </span>
                        )}
                      </div>

                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-semibold text-muted-foreground text-sm">
                          ₦
                        </span>
                        <input
                          type="number"
                          step="100"
                          min="100"
                          value={amountMajor || ''}
                          onChange={(e) => setAmountMajor(Number(e.target.value))}
                          required
                          className="w-full rounded-xl border border-input bg-background pl-8 pr-3 py-2.5 text-base font-bold font-mono focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                        />
                      </div>

                      {/* Quick Amount Presets */}
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        <span className="text-xs text-muted-foreground self-center mr-1">Quick:</span>
                        {QUICK_AMOUNTS.map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => setAmountMajor(amt)}
                            className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-all ${
                              amountMajor === amt
                                ? 'bg-primary text-primary-foreground border-primary font-semibold shadow-xs'
                                : 'bg-muted/30 border-border text-foreground hover:bg-muted'
                            }`}
                          >
                            +{amt.toLocaleString()}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Mandatory Audit Reason */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-semibold text-foreground">
                          Reason <span className="text-rose-500">*</span>
                        </label>
                        <span
                          className={`text-xs font-mono ${
                            fundReason.trim().length >= 10 && fundReason.trim().length <= 500
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-muted-foreground'
                          }`}
                        >
                          {fundReason.trim().length} / 500 chars (min 10)
                        </span>
                      </div>
                      <textarea
                        rows={3}
                        value={fundReason}
                        onChange={(e) => setFundReason(e.target.value)}
                        placeholder="e.g. Approved manual funding requested via support ticket #4821..."
                        required
                        className="w-full rounded-xl border border-input bg-background p-3 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all resize-none"
                      />
                      <p className="text-[11px] text-muted-foreground">
                        Provide a clear, detailed justification for audit & compliance record.
                      </p>
                    </div>

                    {fundErrorMsg && (
                      <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-600 dark:text-rose-400 flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                        <span>{fundErrorMsg}</span>
                      </div>
                    )}

                    <Button
                      type="submit"
                      disabled={fundByEmail.isPending}
                      className="w-full sm:w-auto gap-2 bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl px-6 py-2.5 shadow-xs"
                    >
                      <PlusCircle className="h-4 w-4" />
                      {fundByEmail.isPending ? 'Funding Wallet...' : 'Fund Wallet Now'}
                    </Button>
                  </form>
                </div>

                {/* Right Side Info & Result Panel */}
                <div className="lg:col-span-5 space-y-4">
                  {fundResult ? (
                    <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-6 space-y-4 shadow-xs">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 shrink-0">
                          <CheckCircle2 className="h-6 w-6" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-foreground">Wallet Funded Successfully</h3>
                          <p className="text-xs text-muted-foreground">Transaction completed & logged</p>
                        </div>
                      </div>

                      <div className="space-y-2 border-t border-emerald-500/20 pt-4 text-xs">
                        <div className="flex justify-between py-1 border-b border-emerald-500/10">
                          <span className="text-muted-foreground">Target Email:</span>
                          <span className="font-semibold text-foreground font-mono">{email}</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-emerald-500/10">
                          <span className="text-muted-foreground">New Available Balance:</span>
                          <span className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                            {formatNaira(fundResult.available_balance_cents)}
                          </span>
                        </div>
                        <div className="flex justify-between py-1">
                          <span className="text-muted-foreground">Wallet ID:</span>
                          <span className="font-mono text-muted-foreground text-[11px] truncate max-w-[180px]">
                            {fundResult.uuid}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-border bg-card/60 p-6 space-y-4">
                      <div className="flex items-center gap-2.5 text-primary font-semibold text-xs">
                        <Info className="h-4 w-4" />
                        <span>Direct Email Funding Guidelines</span>
                      </div>
                      <ul className="space-y-2.5 text-xs text-muted-foreground">
                        <li className="flex items-start gap-2">
                          <ArrowRight className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                          <span>Ensure the user email matches an active registered account in the system.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <ArrowRight className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                          <span>Funds are immediately added to the user's available balance upon submission.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <ArrowRight className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                          <span>All manual fundings require a valid reason for auditing purposes.</span>
                        </li>
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Bank Transfer Verification Section */}
            {activeTab === 'bank' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 rounded-2xl border border-border bg-card p-6 shadow-xs space-y-5">
                  <div className="flex items-center justify-between border-b border-border pb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                        <Hash className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-foreground">Verify Bank Transfer Funding</h2>
                        <p className="text-xs text-muted-foreground">Confirm or reject a funding transaction by UUID</p>
                      </div>
                    </div>
                  </div>

                  {/* UUID Lookup Form */}
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-foreground">
                        Funding Reference UUID <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <Hash className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <input
                          type="text"
                          value={lookupUuid}
                          onChange={(e) => setLookupUuid(e.target.value)}
                          placeholder="e.g. 9c7e2b40-4444-4444-8888-dddddddddddd"
                          className="w-full rounded-xl border border-input bg-background pl-9 pr-3 py-2.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                        />
                      </div>
                    </div>

                    {errorMsg && (
                      <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-600 dark:text-rose-400 flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                        <span>{errorMsg}</span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <Button
                        onClick={() => setBankConfirmAction('confirm')}
                        disabled={!lookupUuid.trim() || confirmFunding.isPending || rejectFunding.isPending}
                        className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl px-5"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Confirm Funding
                      </Button>

                      <Button
                        variant="outline"
                        onClick={() => setBankConfirmAction('reject')}
                        disabled={!lookupUuid.trim() || confirmFunding.isPending || rejectFunding.isPending}
                        className="gap-2 border-rose-500/30 text-rose-600 hover:bg-rose-500/10 dark:hover:bg-rose-500/20 rounded-xl px-5"
                      >
                        <XCircle className="h-4 w-4" />
                        Reject Funding
                      </Button>
                    </div>
                  </div>

                  {/* Result breakdown card */}
                  {result && (
                    <div className="rounded-xl border border-border bg-muted/20 p-5 space-y-4 mt-6">
                      <div className="flex items-center justify-between pb-3 border-b border-border">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-foreground">{result.uuid}</span>
                          <button
                            onClick={() => copyToClipboard(result.uuid)}
                            className="p-1 text-muted-foreground hover:text-foreground rounded-md transition-colors"
                            title="Copy UUID"
                          >
                            {copiedUuid ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                          </button>
                        </div>
                        <Badge
                          variant={
                            result.status === 'completed'
                              ? 'success'
                              : result.status === 'failed'
                              ? 'destructive'
                              : 'warning'
                          }
                        >
                          {result.status}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-3 gap-3 text-center">
                        <div className="bg-background rounded-lg p-2.5 border border-border">
                          <span className="text-[10px] text-muted-foreground block font-medium">Gross Amount</span>
                          <span className="text-xs font-bold text-foreground">{formatNaira(result.gross_amount_cents)}</span>
                        </div>
                        <div className="bg-background rounded-lg p-2.5 border border-border">
                          <span className="text-[10px] text-muted-foreground block font-medium">Fee</span>
                          <span className="text-xs font-semibold text-muted-foreground">{formatNaira(result.fee_amount_cents)}</span>
                        </div>
                        <div className="bg-background rounded-lg p-2.5 border border-border">
                          <span className="text-[10px] text-muted-foreground block font-medium">Net Amount</span>
                          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                            {formatNaira(result.net_amount_cents)}
                          </span>
                        </div>
                      </div>

                      <div className="text-xs text-muted-foreground flex justify-between pt-1">
                        <span>
                          {result.completed_at
                            ? `Completed: ${formatDateTime(result.completed_at)}`
                            : `Created: ${formatDateTime(result.created_at)}`}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Side Notice */}
                <div className="lg:col-span-5">
                  <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-6 space-y-3">
                    <div className="flex items-center gap-2.5 text-amber-700 dark:text-amber-300 font-semibold text-xs">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>Note on Bank-Transfer Pending Queue</span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      The admin API only exposes direct confirm/reject actions on a known funding reference UUID. To process a request, retrieve the UUID from the user's support ticket or reference proof.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Confirmation Modal for Direct Funding */}
      <ConfirmModal
        isOpen={showFundConfirmModal}
        onClose={() => setShowFundConfirmModal(false)}
        onConfirm={executeFundByEmail}
        title="Confirm Direct Wallet Funding"
        description={`Are you sure you want to fund ${email} with ${formatNaira(majorToCents(amountMajor))}? This operation will credit the user's balance immediately.`}
        confirmText="Confirm Funding"
        variant="info"
        isLoading={fundByEmail.isPending}
      />

      {/* Confirmation Modal for Bank Transfer Confirm */}
      <ConfirmModal
        isOpen={bankConfirmAction === 'confirm'}
        onClose={() => setBankConfirmAction(null)}
        onConfirm={handleConfirmBankFunding}
        title="Confirm Bank Funding Transaction"
        description={`Are you sure you want to approve and confirm bank transfer funding transaction UUID ${lookupUuid}?`}
        confirmText="Approve Funding"
        variant="info"
        isLoading={confirmFunding.isPending}
      />

      {/* Confirmation Modal for Bank Transfer Reject */}
      <ConfirmModal
        isOpen={bankConfirmAction === 'reject'}
        onClose={() => setBankConfirmAction(null)}
        onConfirm={handleRejectBankFunding}
        title="Reject Bank Funding Transaction"
        description={`Are you sure you want to reject bank transfer funding transaction UUID ${lookupUuid}? This action cannot be undone.`}
        confirmText="Reject Funding"
        variant="danger"
        isLoading={rejectFunding.isPending}
      />
    </div>
  );
}

