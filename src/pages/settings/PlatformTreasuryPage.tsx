import React, { useState } from 'react';
import {
  Landmark,
  PlusCircle,
  ArrowDownCircle,
  ArrowUpCircle,
  Check,
  Wallet,
  History,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  AlertCircle,
  Copy,
  CheckCheck,
} from 'lucide-react';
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

const PRESET_AMOUNTS = [10000, 50000, 100000, 500000, 1000000];

export function PlatformTreasuryPage() {
  const canView = useAdminPermission('wallets.view');
  const canFund = useAdminPermission('wallets.adjust');

  const { data: treasury, isLoading } = usePlatformTreasury();
  const fundTreasury = useFundPlatformTreasury();

  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const [cursorHistory, setCursorHistory] = useState<(string | undefined)[]>([]);
  const { data: txPage, isLoading: txLoading } = usePlatformTreasuryTransactions(cursor);

  const [amountMajor, setAmountMajor] = useState(50000); // ₦50,000 default
  const [reason, setReason] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saved, setSaved] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!canView) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive mb-1">
          <AlertCircle className="h-6 w-6" />
        </div>
        <p className="text-base font-bold text-foreground">Access Restricted</p>
        <p className="text-xs text-muted-foreground max-w-sm">
          You don't have the required permissions to view the platform treasury ledger.
        </p>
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

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(text);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleFundSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (reason.trim().length < 10) {
      setErrorMsg('Reason must be at least 10 characters explaining this treasury credit.');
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
      setTimeout(() => setSaved(false), 3500);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  return (
    <div className="space-y-8">
      {/* ── Page Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card rounded-2xl border border-border p-6 shadow-xs">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary shrink-0 border border-primary/20">
            <Landmark className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black tracking-tight text-foreground">Platform Treasury</h1>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold border border-emerald-500/20">
                Corporate Reserve
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Managed central treasury account used to pay fulfillment networks (e.g., TaskFarm) — completely isolated from advertiser wallets.
            </p>
          </div>
        </div>
      </div>

      {/* ── Treasury Stat Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Current Available Balance */}
        <div className="rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/5 via-card to-card p-6 shadow-xs relative overflow-hidden group hover:border-primary/50 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Current Balance</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-black font-mono text-primary mt-2">
            {isLoading ? '…' : formatNaira(treasury?.balance_cents)}
          </p>
          <p className="text-[11px] font-medium text-muted-foreground mt-1">Available for partner payouts</p>
        </div>

        {/* Lifetime Funded */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-2 hover:border-emerald-500/30 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <ArrowDownCircle className="h-4 w-4 text-emerald-500" /> Lifetime Funded
            </span>
            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md flex items-center gap-0.5">
              <ArrowDownRight className="h-3 w-3" /> Deposits
            </span>
          </div>
          <p className="text-2xl font-black font-mono text-foreground">
            {isLoading ? '…' : formatNaira(treasury?.lifetime_funded_cents)}
          </p>
          <p className="text-[11px] font-medium text-muted-foreground">Total admin injections</p>
        </div>

        {/* Lifetime Paid Out */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-2 hover:border-rose-500/30 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <ArrowUpCircle className="h-4 w-4 text-rose-500" /> Lifetime Paid Out
            </span>
            <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-md flex items-center gap-0.5">
              <ArrowUpRight className="h-3 w-3" /> Payouts
            </span>
          </div>
          <p className="text-2xl font-black font-mono text-foreground">
            {isLoading ? '…' : formatNaira(treasury?.lifetime_paid_out_cents)}
          </p>
          <p className="text-[11px] font-medium text-muted-foreground">Settled fulfillment costs</p>
        </div>
      </div>

      {/* ── Fund Treasury Form ── */}
      {canFund && (
        <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <div>
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                <PlusCircle className="h-5 w-5 text-primary" />
                Deposit &amp; Credit Treasury
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Inject capital into the platform treasury (e.g. after bank wire settlement or partner funding).
              </p>
            </div>
            <span className="text-xs font-bold text-muted-foreground bg-muted px-3 py-1 rounded-lg border border-border hidden sm:inline-block">
              Admin Manual Credit
            </span>
          </div>

          <form onSubmit={handleFundSubmit} className="space-y-5">
            {errorMsg && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs font-bold text-rose-600 dark:text-rose-400 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {saved && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                <Check className="h-4 w-4 shrink-0" />
                <span>Treasury successfully credited with ₦{amountMajor.toLocaleString()}!</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Amount & Presets */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-foreground uppercase tracking-wider">
                  Amount (₦ Naira) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground font-mono">
                    ₦
                  </span>
                  <input
                    type="number"
                    step="100"
                    min="1"
                    value={amountMajor}
                    onChange={(e) => setAmountMajor(Number(e.target.value))}
                    required
                    className="w-full rounded-xl border border-input bg-background pl-8 pr-4 py-2.5 text-sm font-mono font-black text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-colors"
                  />
                </div>

                {/* Quick Presets */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase mr-1">Quick Presets:</span>
                  {PRESET_AMOUNTS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAmountMajor(preset)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono transition-all border ${
                        amountMajor === preset
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-muted/50 border-border text-muted-foreground hover:text-foreground hover:bg-muted'
                      }`}
                    >
                      ₦{preset >= 1000000 ? `${preset / 1000000}M` : `${preset / 1000}k`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reason Input */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-foreground uppercase tracking-wider">
                    Reason &amp; Audit Reference <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[10px] font-semibold text-muted-foreground">
                    {reason.trim().length}/10 chars min
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Bank wire deposit ref #TRX-9482 to cover TaskFarm fulfillment operations..."
                  required
                  className="w-full rounded-xl border border-input bg-background p-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/40 transition-colors resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end pt-2 border-t border-border">
              <Button type="submit" disabled={fundTreasury.isPending} className="gap-2 font-bold px-6 h-10 shadow-sm">
                {saved ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Credited!</span>
                  </>
                ) : fundTreasury.isPending ? (
                  <span>Processing Deposit…</span>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Credit Treasury Balance</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* ── Transaction History Table ── */}
      <div className="space-y-4 bg-card rounded-2xl border border-border p-6 shadow-xs">
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div>
            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
              <History className="h-5 w-5 text-primary" />
              Treasury Ledger Audit Stream
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">Real-time immutable log of all treasury funding deposits and partner payout debits.</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="font-bold text-[11px] uppercase tracking-wider">Event Reference</TableHead>
                <TableHead className="font-bold text-[11px] uppercase tracking-wider text-center">Type</TableHead>
                <TableHead className="font-bold text-[11px] uppercase tracking-wider">Amount</TableHead>
                <TableHead className="font-bold text-[11px] uppercase tracking-wider">Balance After</TableHead>
                <TableHead className="font-bold text-[11px] uppercase tracking-wider">Reason / Reference</TableHead>
                <TableHead className="font-bold text-[11px] uppercase tracking-wider text-right">Timestamp</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {txLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-xs font-semibold text-muted-foreground">
                    Loading treasury transactions...
                  </TableCell>
                </TableRow>
              ) : transactions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Landmark className="h-8 w-8 text-muted-foreground/50" />
                      <p className="text-xs font-bold text-foreground">No treasury transactions recorded yet.</p>
                      <p className="text-[11px] text-muted-foreground">Fund the treasury above to initiate the ledger.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                transactions.map((t) => {
                  const isFund = t.type === 'fund';
                  return (
                    <TableRow key={t.uuid} className="hover:bg-muted/30 transition-colors">
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <code className="font-mono text-xs font-bold bg-muted px-2 py-0.5 rounded-md border border-border max-w-[160px] truncate">
                            {t.event_reference}
                          </code>
                          <button
                            type="button"
                            onClick={() => handleCopy(t.event_reference)}
                            className="text-muted-foreground hover:text-foreground p-1 rounded-md transition-colors"
                            title="Copy event reference"
                          >
                            {copiedId === t.event_reference ? (
                              <CheckCheck className="h-3.5 w-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 border-0 rounded-md ${
                            isFund
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                              : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {isFund ? '+ Fund' : '- Payout'}
                        </Badge>
                      </TableCell>
                      <TableCell className={`font-mono text-xs font-black ${isFund ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                        {isFund ? '+' : '-'} {formatNaira(t.amount_cents)}
                      </TableCell>
                      <TableCell className="font-mono text-xs font-bold text-muted-foreground">
                        {formatNaira(t.balance_after_cents)}
                      </TableCell>
                      <TableCell className="text-xs font-medium text-foreground max-w-xs truncate">
                        {t.reason ?? (t.reference_type ? `${t.reference_type} #${t.reference_id}` : '—')}
                      </TableCell>
                      <TableCell className="text-xs font-semibold text-muted-foreground text-right whitespace-nowrap">
                        {formatDateTime(t.created_at)}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        <CursorPagination hasMore={!!nextCursor} hasPrevious={cursorHistory.length > 0} onNext={handleNext} onPrev={handlePrev} />
      </div>
    </div>
  );
}

