import { useState } from 'react';
import {
  BarChart3,
  Calendar,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  TrendingUp,
  Receipt,
  ArrowDownRight,
  ArrowUpRight,
} from 'lucide-react';
import { useRevenueReport, useReconciliationReport } from '@/hooks/api/useWallets';
import { Tabs } from '@/components/ui/Tabs';
import { Badge } from '@/components/ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { formatNaira, formatDateTime } from '@/lib/formatters';
import { SalesAnalysisTab } from './SalesAnalysisTab';

export function ReportsPage() {
  const [activeTab, setActiveTab] = useState('sales');

  // Mandatory Date Range State for Revenue Report
  const now = new Date();
  const today = now.toISOString().split('T')[0];
  const thirtyDaysAgoDate = new Date(now);
  thirtyDaysAgoDate.setDate(thirtyDaysAgoDate.getDate() - 30);
  const thirtyDaysAgo = thirtyDaysAgoDate.toISOString().split('T')[0];

  const [fromDate, setFromDate] = useState(thirtyDaysAgo);
  const [toDate, setToDate] = useState(today);
  const [rangeError, setRangeError] = useState('');

  const handleDateChange = (newFrom: string, newTo: string) => {
    setFromDate(newFrom);
    setToDate(newTo);
    setRangeError('');
    if (newFrom && newTo) {
      const diffDays = Math.ceil((new Date(newTo).getTime() - new Date(newFrom).getTime()) / 86400000);
      if (diffDays < 0) setRangeError('End date cannot be prior to start date.');
      else if (diffDays > 366) setRangeError('Date range exceeds the maximum allowed cap of 366 days.');
    }
  };

  const applyPreset = (days: number) => {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - days);
    handleDateChange(start.toISOString().split('T')[0], end.toISOString().split('T')[0]);
  };

  const { data: revenue, isLoading: isRevLoading } = useRevenueReport(fromDate, rangeError ? fromDate : toDate);
  const { data: reconciliation, isLoading: isRecLoading } = useReconciliationReport();

  const dateBar = (
      <div className="bg-card rounded-2xl border border-border p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-bold text-foreground uppercase tracking-wider">
            <Calendar className="h-4 w-4 text-primary" />
            <span>Report Date Range:</span>
          </div>

          {/* Date Inputs & Quick Presets */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => applyPreset(7)}
                className="px-2.5 py-1 rounded-lg text-xs font-bold bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              >
                Last 7D
              </button>
              <button
                type="button"
                onClick={() => applyPreset(30)}
                className="px-2.5 py-1 rounded-lg text-xs font-bold bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              >
                Last 30D
              </button>
              <button
                type="button"
                onClick={() => applyPreset(90)}
                className="px-2.5 py-1 rounded-lg text-xs font-bold bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              >
                Last 90D
              </button>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="date"
                value={fromDate}
                onChange={(e) => handleDateChange(e.target.value, toDate)}
                required
                className="rounded-xl border border-input bg-background px-3 py-1.5 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-colors"
              />
              <span className="text-xs font-bold text-muted-foreground">to</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => handleDateChange(fromDate, e.target.value)}
                required
                className="rounded-xl border border-input bg-background px-3 py-1.5 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-colors"
              />
            </div>
          </div>
        </div>

        {rangeError && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs font-bold text-rose-600 dark:text-rose-400">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{rangeError}</span>
          </div>
        )}
      </div>
  );

  return (
    <div className="space-y-8">
      {/* ── Page Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card rounded-2xl border border-border p-6 shadow-xs">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary shrink-0 border border-primary/20">
            <BarChart3 className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black tracking-tight text-foreground">Financial &amp; Audit Reports</h1>
              <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-bold border border-primary/20">
                Ledger Audit
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Comprehensive breakdown of platform commissions, VAT taxes, advertiser inflows, and partner reconciliation.
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <Tabs
        tabs={[
          { id: 'sales', label: 'Sales Analysis' },
          { id: 'revenue', label: 'Revenue & Volume Breakdown' },
          // { id: 'reconciliation', label: 'Ledger Reconciliation & Health' },
        ]}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === 'sales' ? (
        <div className="space-y-6">
          {dateBar}
          <SalesAnalysisTab from={fromDate} to={rangeError ? fromDate : toDate} />
        </div>
      ) : activeTab === 'revenue' ? (
        <div className="space-y-6">
          {dateBar}
          {/* Revenue Breakdown Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Commission Fee */}
            <div className="rounded-2xl border border-primary/30 bg-linear-to-br from-primary/5 via-card to-card p-5 shadow-xs space-y-2 hover:border-primary/50 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Platform Commission</span>
                <div className="h-8 w-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <TrendingUp className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-black font-mono text-primary">
                {isRevLoading ? '…' : formatNaira(revenue?.summary.fee_revenue_cents)}
              </p>
              <p className="text-[11px] font-medium text-muted-foreground">Commission earned in period</p>
            </div>

            {/* Tax Collected (VAT) */}
            <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-2 hover:border-sky-500/30 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Tax Collected (VAT)</span>
                <div className="h-8 w-8 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                  <Receipt className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-black font-mono text-sky-600 dark:text-sky-400">
                {isRevLoading ? '…' : formatNaira(revenue?.summary.tax_revenue_cents)}
              </p>
              <p className="text-[11px] font-medium text-muted-foreground">Remittable statutory tax</p>
            </div>

            {/* Bank Funding Inflows */}
            <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-2 hover:border-emerald-500/30 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Bank Funding Volume</span>
                <div className="h-8 w-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <ArrowDownRight className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                {isRevLoading ? '…' : formatNaira(revenue?.summary.funding_volume_cents)}
              </p>
              <p className="text-[11px] font-medium text-muted-foreground">Total verified inflows</p>
            </div>

            {/* Withdrawal Outflows */}
            <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-2 hover:border-amber-500/30 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Payout Volume</span>
                <div className="h-8 w-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <ArrowUpRight className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-black font-mono text-amber-600 dark:text-amber-400">
                {isRevLoading ? '…' : formatNaira(revenue?.summary.withdrawal_volume_cents)}
              </p>
              <p className="text-[11px] font-medium text-muted-foreground">Settled wallet withdrawals</p>
            </div>
          </div>

          {/* Daily Series Rollup Table */}
          <div className="bg-card rounded-2xl border border-border p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <h2 className="text-base font-bold text-foreground">Daily Revenue Series Rollup</h2>
                <p className="text-xs text-muted-foreground mt-0.5">Day-by-day financial performance breakdown across the selected date range.</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead className="font-bold text-[11px] uppercase tracking-wider">Date</TableHead>
                    <TableHead className="font-bold text-[11px] uppercase tracking-wider">Fee Revenue</TableHead>
                    <TableHead className="font-bold text-[11px] uppercase tracking-wider">Tax Revenue</TableHead>
                    <TableHead className="font-bold text-[11px] uppercase tracking-wider">Funding Inflows</TableHead>
                    <TableHead className="font-bold text-[11px] uppercase tracking-wider">Withdrawal Outflows</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isRevLoading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-xs font-semibold text-muted-foreground">
                        Loading daily financial series...
                      </TableCell>
                    </TableRow>
                  ) : !revenue || revenue.series.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <BarChart3 className="h-8 w-8 text-muted-foreground/50" />
                          <p className="text-xs font-bold text-foreground">No financial activity recorded in this range.</p>
                          <p className="text-[11px] text-muted-foreground">Select a wider date range filter above.</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    revenue.series.map((row) => (
                      <TableRow key={row.date} className="hover:bg-muted/30 transition-colors">
                        <TableCell className="font-bold text-xs text-foreground font-mono">{row.date}</TableCell>
                        <TableCell className="font-mono text-xs font-black text-primary">{formatNaira(row.fee_revenue_cents)}</TableCell>
                        <TableCell className="font-mono text-xs font-bold text-sky-600 dark:text-sky-400">{formatNaira(row.tax_revenue_cents)}</TableCell>
                        <TableCell className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">{formatNaira(row.funding_volume_cents)}</TableCell>
                        <TableCell className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400">{formatNaira(row.withdrawal_volume_cents)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
      ) : (
        /* Reconciliation Health View */
        <div className="space-y-6">
          {isRecLoading ? (
            <div className="rounded-2xl border border-border bg-card p-8 text-center text-xs font-semibold text-muted-foreground">
              Loading ledger reconciliation status...
            </div>
          ) : reconciliation?.has_drift ? (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 flex items-start gap-4 shadow-xs">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500 text-white font-bold shrink-0 shadow-sm">
                <ShieldAlert className="h-7 w-7" />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-3">
                  <h2 className="text-base sm:text-lg font-black text-rose-700 dark:text-rose-300">
                    Reconciliation Status: DRIFT DETECTED
                  </h2>
                  <Badge variant="destructive" className="font-bold px-2.5 py-0.5">
                    {reconciliation.wallets_with_drift.length} Affected Wallet{reconciliation.wallets_with_drift.length === 1 ? '' : 's'}
                  </Badge>
                </div>
                <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                  Last automated check run at {formatDateTime(reconciliation.last_checked_at)}. A variance was detected between user ledger entries and provider balances.
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 flex items-start gap-4 shadow-xs">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500 text-white font-bold shrink-0 shadow-sm">
                <ShieldCheck className="h-7 w-7" />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-3">
                  <h2 className="text-base sm:text-lg font-black text-emerald-700 dark:text-emerald-300">
                    Reconciliation Status: LEDGER HEALTHY
                  </h2>
                  <Badge className="bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-500/30">
                    0 Balance Drift
                  </Badge>
                </div>
                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                  {reconciliation
                    ? `Last automated check passed at ${formatDateTime(reconciliation.last_checked_at)}. All advertiser wallet balances match ledger state.`
                    : 'All advertiser balances match expected ledger state.'}
                </p>
              </div>
            </div>
          )}

          {reconciliation?.has_drift && reconciliation.wallets_with_drift.length > 0 && (
            <div className="bg-card rounded-2xl border border-border p-6 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-foreground">Affected Wallet Drift Payload</h3>
              <pre className="rounded-xl border border-border bg-muted/40 p-4 text-[11px] font-mono overflow-x-auto text-foreground">
                {JSON.stringify(reconciliation.wallets_with_drift, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

