import { useState } from 'react';
import { BarChart3, Calendar, ShieldCheck, ShieldAlert, AlertTriangle } from 'lucide-react';
import { useRevenueReport, useReconciliationReport } from '@/hooks/api/useWallets';
import { Tabs } from '@/components/ui/Tabs';
import { Badge } from '@/components/ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { formatNaira, formatDateTime } from '@/lib/formatters';

export function ReportsPage() {
  const [activeTab, setActiveTab] = useState('revenue');

  // Mandatory Date Range State for Revenue Report — clamped to <=366 days client-side,
  // since the backend's own range-cap error on this endpoint has no `error_code`.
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

  const { data: revenue } = useRevenueReport(fromDate, rangeError ? fromDate : toDate);
  const { data: reconciliation } = useReconciliationReport();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <BarChart3 className="h-6 w-6 text-primary" />
          Financial & Reconciliation Reports
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Audit platform revenue, tax collections, bank wire volume, and ledger integrity.
        </p>
      </div>

      <Tabs
        tabs={[
          { id: 'revenue', label: 'Revenue Report (Mandatory Date Range)' },
          { id: 'reconciliation', label: 'Reconciliation & Health View' },
        ]}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === 'revenue' ? (
        <div className="space-y-6">
          {/* Mandatory Date Picker Bar */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border bg-card p-4 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <Calendar className="h-4 w-4 text-primary" />
              <span>Mandatory Report Range Filter:</span>
            </div>
            <div className="flex items-center gap-3">
              <div>
                <label className="block text-[10px] text-muted-foreground mb-0.5">From Date</label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => handleDateChange(e.target.value, toDate)}
                  required
                  className="rounded-md border bg-background px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-primary font-semibold"
                />
              </div>
              <span className="text-xs text-muted-foreground mt-3">to</span>
              <div>
                <label className="block text-[10px] text-muted-foreground mb-0.5">To Date</label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => handleDateChange(fromDate, e.target.value)}
                  required
                  className="rounded-md border bg-background px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-primary font-semibold"
                />
              </div>
            </div>
          </div>

          {rangeError && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs font-semibold text-rose-600 dark:text-rose-400">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <span>{rangeError}</span>
            </div>
          )}

          {/* Revenue Breakdown Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border bg-card p-5 shadow-xs">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                Platform Commission Fee
              </span>
              <span className="text-2xl font-bold font-mono text-primary block mt-2">
                {formatNaira(revenue?.summary.fee_revenue_cents)}
              </span>
              <span className="text-[11px] text-muted-foreground">Selected date range</span>
            </div>

            <div className="rounded-2xl border bg-card p-5 shadow-xs">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                Tax Collected (VAT)
              </span>
              <span className="text-2xl font-bold font-mono text-sky-600 dark:text-sky-400 block mt-2">
                {formatNaira(revenue?.summary.tax_revenue_cents)}
              </span>
              <span className="text-[11px] text-muted-foreground">Selected date range</span>
            </div>

            <div className="rounded-2xl border bg-card p-5 shadow-xs">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                Bank Funding Volume
              </span>
              <span className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400 block mt-2">
                {formatNaira(revenue?.summary.funding_volume_cents)}
              </span>
              <span className="text-[11px] text-muted-foreground">Verified Inflows</span>
            </div>

            <div className="rounded-2xl border bg-card p-5 shadow-xs">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                Payout Volume
              </span>
              <span className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400 block mt-2">
                {formatNaira(revenue?.summary.withdrawal_volume_cents)}
              </span>
              <span className="text-[11px] text-muted-foreground">Settled Outflows</span>
            </div>
          </div>

          {/* Daily Series Breakdown Table */}
          <div className="space-y-3">
            <h3 className="text-base font-bold text-foreground">Daily Revenue Series</h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Fee Revenue</TableHead>
                  <TableHead>Tax Revenue</TableHead>
                  <TableHead>Funding Volume</TableHead>
                  <TableHead>Withdrawal Volume</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!revenue || revenue.series.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-6 text-muted-foreground text-xs">
                      No daily rollup rows in this range yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  revenue.series.map((row) => (
                    <TableRow key={row.date}>
                      <TableCell className="font-semibold text-foreground">{row.date}</TableCell>
                      <TableCell className="font-mono text-xs font-bold text-primary">{formatNaira(row.fee_revenue_cents)}</TableCell>
                      <TableCell className="font-mono text-xs font-bold text-sky-600 dark:text-sky-400">{formatNaira(row.tax_revenue_cents)}</TableCell>
                      <TableCell className="font-mono text-xs text-emerald-600 dark:text-emerald-400">{formatNaira(row.funding_volume_cents)}</TableCell>
                      <TableCell className="font-mono text-xs text-amber-600 dark:text-amber-400">{formatNaira(row.withdrawal_volume_cents)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      ) : (
        /* Reconciliation Health View (No params) */
        <div className="space-y-6">
          {reconciliation?.has_drift ? (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 flex items-start gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500 text-white font-bold shrink-0">
                <ShieldAlert className="h-7 w-7" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-rose-700 dark:text-rose-300">
                    Ledger & Provider Balance Reconciliation Status: DRIFT DETECTED
                  </h2>
                  <Badge variant="destructive">{reconciliation.wallets_with_drift.length} Wallets Affected</Badge>
                </div>
                <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                  Last checked {formatDateTime(reconciliation.last_checked_at)}. The exact per-wallet drift shape is
                  freeform, written by an out-of-scope reconciliation job — raw dump below.
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 flex items-start gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500 text-white font-bold shrink-0">
                <ShieldCheck className="h-7 w-7" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-emerald-700 dark:text-emerald-300">
                    Ledger & Provider Balance Reconciliation Status: HEALTHY
                  </h2>
                  <Badge variant="success">0 Drift</Badge>
                </div>
                <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">
                  {reconciliation
                    ? `Last checked ${formatDateTime(reconciliation.last_checked_at)}.`
                    : 'Loading reconciliation status...'}
                </p>
              </div>
            </div>
          )}

          {reconciliation?.has_drift && reconciliation.wallets_with_drift.length > 0 && (
            <pre className="rounded-xl border bg-muted/20 p-4 text-[11px] font-mono overflow-x-auto">
              {JSON.stringify(reconciliation.wallets_with_drift, null, 2)}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
