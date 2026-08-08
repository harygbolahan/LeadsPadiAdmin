import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Wallet, ArrowLeft, PlusCircle, MinusCircle, Snowflake } from 'lucide-react';
import {
  useWallet,
  useWalletTransactions,
  useAdjustWallet,
  useFreezeWallet,
  useUnfreezeWallet,
} from '@/hooks/api/useWallets';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/Modal';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { CursorPagination } from '@/components/ui/Pagination';
import { formatNaira, formatDateTime, majorToCents } from '@/lib/formatters';
import { ApiError } from '@/lib/apiClient';

export function WalletDetailPage() {
  const { id: uuid } = useParams<{ id: string }>();

  const { data: wallet, isLoading } = useWallet(uuid);
  const adjustWallet = useAdjustWallet();
  const freezeWallet = useFreezeWallet();
  const unfreezeWallet = useUnfreezeWallet();
  const canAdjust = useAdminPermission('wallets.adjust');

  // Filters & Cursor state
  const [typeFilter, setTypeFilter] = useState('all');
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const [cursorHistory, setCursorHistory] = useState<(string | undefined)[]>([]);
  const { data: txPage } = useWalletTransactions(uuid, { type: typeFilter === 'all' ? undefined : typeFilter, cursor });

  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [adjustType, setAdjustType] = useState<'credit' | 'debit'>('credit');
  const [amountMajor, setAmountMajor] = useState(10000); // ₦10,000
  const [reason, setReason] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (isLoading || !wallet) {
    return <div className="text-center py-16 text-sm text-muted-foreground">Loading wallet...</div>;
  }

  const transactions = txPage?.data ?? [];
  const nextCursorUrl = txPage?.links?.next;
  const nextCursor = nextCursorUrl ? new URL(nextCursorUrl).searchParams.get('cursor') ?? undefined : undefined;

  const handleNext = () => {
    if (!nextCursor) return;
    setCursorHistory((h) => [...h, cursor]);
    setCursor(nextCursor);
  };
  const handlePrev = () => {
    setCursorHistory((h) => {
      const next = [...h];
      const prevCursor = next.pop();
      setCursor(prevCursor);
      return next;
    });
  };

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (reason.length < 10 || reason.length > 500) {
      setErrorMsg('Mandatory adjustment reason must be between 10 and 500 characters.');
      return;
    }
    if (amountMajor <= 0) {
      setErrorMsg('Amount must be greater than zero.');
      return;
    }
    try {
      await adjustWallet.mutateAsync({
        uuid: wallet.uuid,
        amount_cents: majorToCents(amountMajor),
        is_credit: adjustType === 'credit',
        reason,
      });
      setIsAdjustModalOpen(false);
      setReason('');
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  const toggleFreeze = () => {
    if (wallet.is_frozen) unfreezeWallet.mutate(wallet.uuid);
    else freezeWallet.mutate(wallet.uuid);
  };

  return (
    <div className="space-y-8">
      {/* Back link */}
      {wallet.organization && (
        <Link
          to={`/admin/organizations/${wallet.organization.uuid}`}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-medium"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {wallet.organization.name} Profile
        </Link>
      )}

      {/* Wallet Card Header */}
      <div className="rounded-2xl border bg-card p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary font-bold text-xl">
              <Wallet className="h-7 w-7" />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-xl font-bold text-foreground">{wallet.organization?.name ?? 'Organization'} Wallet Ledger</h1>
                {wallet.is_frozen && <Badge variant="destructive">Frozen</Badge>}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Wallet: <code className="font-mono">{wallet.uuid}</code> • Currency: {wallet.currency_code}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {canAdjust && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={toggleFreeze}
                  disabled={freezeWallet.isPending || unfreezeWallet.isPending}
                  className={`gap-1 text-xs ${
                    wallet.is_frozen ? 'border-emerald-500/30 text-emerald-600' : 'border-sky-500/30 text-sky-600'
                  }`}
                >
                  <Snowflake className="h-4 w-4" />
                  {wallet.is_frozen ? 'Unfreeze Wallet' : 'Freeze Wallet'}
                </Button>

                <Button size="sm" onClick={() => setIsAdjustModalOpen(true)} className="gap-1.5">
                  <PlusCircle className="h-4 w-4" />
                  Adjust Balance
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Current Balance Indicator */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border bg-primary/5 border-primary/20 p-4">
            <span className="text-xs text-muted-foreground block font-medium">Available Balance</span>
            <span className="text-2xl font-bold font-mono text-primary">{formatNaira(wallet.available_balance_cents)}</span>
          </div>
          <div className="rounded-xl border bg-muted/20 p-4">
            <span className="text-xs text-muted-foreground block font-medium">Reserved Balance</span>
            <span className="text-lg font-bold font-mono text-foreground">{formatNaira(wallet.reserved_balance_cents)}</span>
          </div>
          <div className="rounded-xl border bg-muted/20 p-4">
            <span className="text-xs text-muted-foreground block font-medium">Lifetime Funded / Spent</span>
            <span className="text-xs font-semibold font-mono text-foreground block">
              {formatNaira(wallet.lifetime_funded_cents)} / {formatNaira(wallet.lifetime_spent_cents)}
            </span>
          </div>
        </div>
      </div>

      {/* Ledger Transactions Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-foreground">Wallet Ledger Transactions</h2>
            <p className="text-xs text-muted-foreground">
              Cursor-paginated audit stream of credits, debits, adjustments, and fees.
            </p>
          </div>

          {/* Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setCursor(undefined);
              setCursorHistory([]);
            }}
            className="rounded-lg border bg-card px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="all">All Transaction Types</option>
            <option value="funding">Funding</option>
            <option value="spend">Spend</option>
            <option value="reservation">Reservation</option>
            <option value="release">Release</option>
            <option value="platform_fee">Platform Fee</option>
            <option value="tax">Tax</option>
            <option value="withdrawal">Withdrawal</option>
            <option value="refund">Refund</option>
            <option value="manual_adjustment">Manual Adjustment</option>
            <option value="correction">Correction</option>
            <option value="coupon_credit">Coupon Credit</option>
          </select>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Event Reference</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Balance After</TableHead>
              <TableHead>Notes</TableHead>
              <TableHead>Timestamp</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-6 text-muted-foreground text-xs">
                  No ledger transactions match this filter.
                </TableCell>
              </TableRow>
            ) : (
              transactions.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-mono text-xs font-semibold text-foreground max-w-[180px] truncate">
                    {t.event_reference}
                  </TableCell>
                  <TableCell>
                    <Badge variant={t.direction === 'credit' ? 'success' : 'destructive'}>{t.type}</Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs font-bold">
                    {t.direction === 'credit' ? '+' : '-'} {formatNaira(t.amount_cents)}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{formatNaira(t.balance_after)}</TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-sm truncate">{t.notes ?? '—'}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{formatDateTime(t.created_at)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <CursorPagination hasMore={!!nextCursor} hasPrevious={cursorHistory.length > 0} onNext={handleNext} onPrev={handlePrev} />
      </div>

      {/* Adjust Balance Modal */}
      <Modal
        isOpen={isAdjustModalOpen}
        onClose={() => setIsAdjustModalOpen(false)}
        title="Adjust Organization Wallet Balance"
        description="Manually credit or debit ledger funds. A mandatory reason (10–500 chars) is logged to audit trails."
      >
        <form onSubmit={handleAdjustSubmit} className="space-y-4 pt-2">
          {errorMsg && (
            <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-600">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setAdjustType('credit')}
              className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-bold transition-colors ${
                adjustType === 'credit'
                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'bg-muted/30 text-muted-foreground'
              }`}
            >
              <PlusCircle className="h-4 w-4" /> Credit (+)
            </button>
            <button
              type="button"
              onClick={() => setAdjustType('debit')}
              className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-bold transition-colors ${
                adjustType === 'debit'
                  ? 'border-rose-500 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                  : 'bg-muted/30 text-muted-foreground'
              }`}
            >
              <MinusCircle className="h-4 w-4" /> Debit (-)
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Adjustment Amount (in Naira ₦)
            </label>
            <input
              type="number"
              step="100"
              min="1"
              value={amountMajor}
              onChange={(e) => setAmountMajor(Number(e.target.value))}
              required
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm font-mono font-bold focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Mandatory Audit Reason (10–500 chars)
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Promotional bonus credit issued by finance operator..."
              required
              className="w-full rounded-lg border bg-background p-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button type="button" variant="outline" onClick={() => setIsAdjustModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={adjustWallet.isPending}>
              {adjustWallet.isPending ? 'Executing...' : 'Execute Balance Adjustment'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
