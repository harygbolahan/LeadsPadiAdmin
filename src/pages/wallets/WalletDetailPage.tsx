import { useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Wallet, ArrowLeft, PlusCircle, MinusCircle, Snowflake } from 'lucide-react';
import { useAdminStore } from '@/stores/useAdminStore';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/Modal';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { CursorPagination } from '@/components/ui/Pagination';
import { formatNaira, formatDateTime, majorToCents } from '@/lib/formatters';

export function WalletDetailPage() {
  const { id } = useParams<{ id: string }>();
  const walletId = Number(id);

  const organizations = useAdminStore((s) => s.organizations);
  const transactions = useAdminStore((s) => s.transactions);
  const adjustWalletBalance = useAdminStore((s) => s.adjustWalletBalance);
  const canAdjust = useAdminPermission('wallets.adjust');

  const org = organizations.find((o) => o.id === walletId) || organizations[0];
  const walletTxs = transactions.filter((t) => t.organization_id === org.id);

  // Filters & Cursor state
  const [typeFilter, setTypeFilter] = useState('all');
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [adjustType, setAdjustType] = useState<'credit' | 'debit'>('credit');
  const [amountMajor, setAmountMajor] = useState(10000); // ₦10,000
  const [reason, setReason] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Frozen State
  const [isFrozen, setIsFrozen] = useState(false);

  const filteredTxs = useMemo(() => {
    return walletTxs.filter((t) => typeFilter === 'all' || t.type === typeFilter);
  }, [walletTxs, typeFilter]);

  const handleAdjustSubmit = (e: React.FormEvent) => {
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

    adjustWalletBalance(org.id, majorToCents(amountMajor), adjustType, reason);
    setIsAdjustModalOpen(false);
    setReason('');
  };

  return (
    <div className="space-y-8">
      {/* Back link */}
      <Link
        to={`/admin/organizations/${org.id}`}
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-medium"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to {org.name} Profile
      </Link>

      {/* Wallet Card Header */}
      <div className="rounded-2xl border bg-card p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary font-bold text-xl">
              <Wallet className="h-7 w-7" />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-xl font-bold text-foreground">{org.name} Wallet Ledger</h1>
                {isFrozen && <Badge variant="destructive">Frozen</Badge>}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Wallet ID: <code className="font-mono">WLT-{org.id}</code> • Billing Mode: {org.billing_mode}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {canAdjust && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsFrozen(!isFrozen)}
                  className={`gap-1 text-xs ${
                    isFrozen ? 'border-emerald-500/30 text-emerald-600' : 'border-sky-500/30 text-sky-600'
                  }`}
                >
                  <Snowflake className="h-4 w-4" />
                  {isFrozen ? 'Unfreeze Wallet' : 'Freeze Wallet'}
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
        <div className="rounded-xl border bg-primary/5 border-primary/20 p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-muted-foreground block font-medium">
              Available Ledger Balance
            </span>
            <span className="text-2xl font-bold font-mono text-primary">
              {formatNaira(org.wallet_balance_cents)}
            </span>
          </div>
          <span className="text-xs font-semibold text-muted-foreground">
            NGN Integer Cents Precision
          </span>
        </div>
      </div>

      {/* Ledger Transactions Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-foreground">Recent Wallet Ledger Transactions</h2>
            <p className="text-xs text-muted-foreground">
              Cursor-paginated audit stream of credits, debits, adjustments, and fees.
            </p>
          </div>

          {/* Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border bg-card px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="all">All Transaction Types</option>
            <option value="credit">Credit</option>
            <option value="debit">Debit</option>
            <option value="adjustment">Adjustment</option>
            <option value="fee">Fee</option>
            <option value="refund">Refund</option>
          </select>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Transaction Reference</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Amount (₦)</TableHead>
              <TableHead>Description & Reason</TableHead>
              <TableHead>Timestamp</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredTxs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-6 text-muted-foreground text-xs">
                  No ledger transactions match this filter.
                </TableCell>
              </TableRow>
            ) : (
              filteredTxs.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-mono text-xs font-semibold text-foreground">
                    {t.reference}
                  </TableCell>
                  <TableCell>
                    <Badge variant={t.type === 'credit' ? 'success' : t.type === 'debit' ? 'destructive' : 'info'}>
                      {t.type}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs font-bold">
                    {t.type === 'credit' ? '+' : '-'} {formatNaira(t.amount_cents)}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-sm">
                    {t.description}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{formatDateTime(t.created_at)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <CursorPagination hasMore={false} onNext={() => {}} />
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
            <Button type="submit">Execute Balance Adjustment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
