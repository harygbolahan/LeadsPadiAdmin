import React, { useState } from 'react';
import { Landmark, PlusCircle, ArrowDownCircle, ArrowUpCircle, Check } from 'lucide-react';
import {
  usePlatformTreasury,
  usePlatformTreasuryTransactions,
  useFundPlatformTreasury,
} from '@/hooks/api/useTreasury';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { CursorPagination } from '@/components/ui/Pagination';
import { formatNaira, formatDateTime, majorToCents } from '@/lib/formatters';
import { ApiError } from '@/lib/apiClient';

export function PlatformTreasuryPage() {
  const canView = useAdminPermission('wallets.view');
  const canFund = useAdminPermission('wallets.adjust');

  const { data: treasury, isLoading } = usePlatformTreasury();
  const fundTreasury = useFundPlatformTreasury();

  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const [cursorHistory, setCursorHistory] = useState<(string | undefined)[]>([]);
  const { data: txPage } = usePlatformTreasuryTransactions(cursor);

  const [amountMajor, setAmountMajor] = useState(10000); // ₦10,000
  const [reason, setReason] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saved, setSaved] = useState(false);

  if (!canView) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3 text-center">
        <p className="text-sm font-semibold text-foreground">You don't have permission to view the platform treasury.</p>
      </div>
    );
  }

  const transactions = txPage?.data ?? [];
  const nextCursor = txPage?.meta?.next_cursor ?? undefined;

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

  const handleFundSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (reason.trim().length < 10) {
      setErrorMsg('Reason must be at least 10 characters.');
      return;
    }
    if (amountMajor <= 0) {
      setErrorMsg('Amount must be greater than zero.');
      return;
    }
    try {
      await fundTreasury.mutateAsync({ amount_cents: majorToCents(amountMajor), reason: reason.trim() });
      setReason('');
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Landmark className="h-6 w-6 text-primary" />
          Platform Treasury
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          The company's own balance for paying fulfillment partners like TaskFarm — separate from any advertiser's wallet.
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border bg-primary/5 border-primary/20 p-5">
          <span className="text-xs text-muted-foreground block font-medium">Current Balance</span>
          <span className="text-2xl font-bold font-mono text-primary">
            {isLoading ? '…' : formatNaira(treasury?.balance_cents)}
          </span>
        </div>
        <div className="rounded-2xl border bg-card p-5">
          <span className="text-xs text-muted-foreground block font-medium flex items-center gap-1.5">
            <ArrowDownCircle className="h-3.5 w-3.5 text-emerald-500" /> Lifetime Funded
          </span>
          <span className="text-xl font-bold font-mono text-foreground">
            {isLoading ? '…' : formatNaira(treasury?.lifetime_funded_cents)}
          </span>
        </div>
        <div className="rounded-2xl border bg-card p-5">
          <span className="text-xs text-muted-foreground block font-medium flex items-center gap-1.5">
            <ArrowUpCircle className="h-3.5 w-3.5 text-rose-500" /> Lifetime Paid Out
          </span>
          <span className="text-xl font-bold font-mono text-foreground">
            {isLoading ? '…' : formatNaira(treasury?.lifetime_paid_out_cents)}
          </span>
        </div>
      </div>

      {/* Fund form */}
      {canFund && (
        <div className="rounded-2xl border bg-card p-6 shadow-xs space-y-4">
          <div>
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <PlusCircle className="h-5 w-5 text-primary" />
              Fund Treasury
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              Manually credit the platform treasury — e.g. after wiring funds to TaskFarm for fulfillment costs.
            </p>
          </div>

          <form onSubmit={handleFundSubmit} className="space-y-4 max-w-lg">
            {errorMsg && (
              <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-600">{errorMsg}</div>
            )}

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Amount (in Naira ₦)</label>
              <input
                type="number"
                step="100"
                min="0"
                value={amountMajor}
                onChange={(e) => setAmountMajor(Number(e.target.value))}
                required
                className="w-full rounded-xl border bg-background px-3 py-2 text-sm font-mono font-bold focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Reason (min. 10 characters)</label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Wired funds to TaskFarm to cover August fulfillment costs..."
                required
                className="w-full rounded-xl border bg-background p-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <p className="text-[11px] text-muted-foreground mt-1">{reason.trim().length}/10 characters minimum</p>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <Button type="submit" disabled={fundTreasury.isPending} className="gap-2">
                {saved ? <Check className="h-4 w-4 text-emerald-400" /> : null}
                {saved ? 'Treasury Funded!' : fundTreasury.isPending ? 'Funding…' : 'Fund Treasury'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Transaction history */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-foreground">Transaction History</h2>
          <p className="text-xs text-muted-foreground">Cursor-paginated audit stream of fundings and payouts to partners.</p>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Event Reference</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Balance After</TableHead>
              <TableHead>Reason / Reference</TableHead>
              <TableHead>Timestamp</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-6 text-muted-foreground text-xs">
                  No treasury transactions yet.
                </TableCell>
              </TableRow>
            ) : (
              transactions.map((t) => (
                <TableRow key={t.uuid}>
                  <TableCell className="font-mono text-xs font-semibold text-foreground max-w-[180px] truncate">
                    {t.event_reference}
                  </TableCell>
                  <TableCell>
                    <Badge variant={t.type === 'fund' ? 'success' : 'destructive'}>{t.type}</Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs font-bold">
                    {t.type === 'fund' ? '+' : '-'} {formatNaira(t.amount_cents)}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{formatNaira(t.balance_after_cents)}</TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-sm truncate">
                    {t.reason ?? (t.reference_type ? `${t.reference_type} #${t.reference_id}` : '—')}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{formatDateTime(t.created_at)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <CursorPagination hasMore={!!nextCursor} hasPrevious={cursorHistory.length > 0} onNext={handleNext} onPrev={handlePrev} />
      </div>
    </div>
  );
}
