import { AlertTriangle, ArrowDownRight, ArrowUpRight, Coins, Receipt, TrendingUp, Wallet } from 'lucide-react';
import { useSalesAnalysis } from '@/hooks/api/useWallets';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { formatNaira } from '@/lib/formatters';

const TYPE_LABELS: Record<string, string> = {
  funding: 'Wallet funding',
  platform_fee: 'Platform fee',
  tax: 'VAT',
  reservation: 'Budget reserved',
  spend: 'Campaign spend',
  release: 'Budget released',
  correction: 'Correction',
  manual_adjustment: 'Manual adjustment',
  withdrawal: 'Withdrawal',
  refund: 'Refund',
  coupon_credit: 'Coupon credit',
  referral_commission: 'Referral commission',
};

const th = 'font-bold text-[11px] uppercase tracking-wider';

function Stat({
  label,
  value,
  sub,
  icon: Icon,
  tone = 'text-foreground',
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ElementType;
  tone?: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</span>
        <div className="h-8 w-8 rounded-xl bg-muted flex items-center justify-center text-muted-foreground">
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className={`text-2xl font-black font-mono ${tone}`}>{value}</p>
      <p className="text-[11px] font-medium text-muted-foreground">{sub}</p>
    </div>
  );
}

function signed(cents: number) {
  return cents < 0 ? 'text-destructive' : 'text-emerald-600 dark:text-emerald-400';
}

export function SalesAnalysisTab({ from, to }: { from: string; to: string }) {
  const { data, isLoading } = useSalesAnalysis(from, to);

  if (isLoading || !data) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 text-center text-xs font-semibold text-muted-foreground">
        Loading sales analysis…
      </div>
    );
  }

  const { money_in, money_out, sales, profit, transactions, by_campaign_type, pricing, series } = data;
  const peak = Math.max(1, ...series.map((d) => Math.abs(d.profit_cents)));

  return (
    <div className="space-y-6">
      {/* Headline: how the profit is made, in plain words. */}
      <div className="rounded-2xl border border-primary/30 bg-linear-to-br from-primary/5 via-card to-card p-6 shadow-xs">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Total profit in this period</p>
        <p className={`mt-1 text-4xl font-black font-mono ${signed(profit.total_profit_cents)}`}>
          {formatNaira(profit.total_profit_cents)}
        </p>
        <p className="mt-3 text-xs font-medium text-muted-foreground leading-relaxed">
          = <span className="font-bold text-foreground">{formatNaira(profit.gross_margin_cents)}</span> sales margin
          (what advertisers paid {formatNaira(sales.revenue_cents)} − what we owe the task partner{' '}
          {formatNaira(sales.task_cost_cents)}) +{' '}
          <span className="font-bold text-foreground">{formatNaira(profit.fee_revenue_cents)}</span> platform fees.
          VAT ({formatNaira(profit.tax_collected_cents)}) is held for remittance and is not counted as profit.
        </p>
      </div>

      {sales.units_without_cost > 0 && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs font-bold text-amber-700 dark:text-amber-400">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            {sales.units_without_cost.toLocaleString()} delivered units have no task-partner cost on record, so their cost
            is counted as ₦0 and the margin is overstated. Sync the payout rate for those campaign types.
          </span>
        </div>
      )}

      {/* Money in / out / sales. */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat
          label="Total Funding"
          value={formatNaira(money_in.funding_cents)}
          sub={`${money_in.funding_count.toLocaleString()} funding transactions`}
          icon={ArrowDownRight}
          tone="text-emerald-600 dark:text-emerald-400"
        />
        <Stat
          label="Total Payouts"
          value={formatNaira(money_out.withdrawals_cents)}
          sub={`${money_out.withdrawals_count.toLocaleString()} withdrawals · ${formatNaira(money_out.pending_withdrawals_cents)} pending (${money_out.pending_withdrawals_count})`}
          icon={ArrowUpRight}
          tone="text-amber-600 dark:text-amber-400"
        />
        <Stat
          label="Total Transactions"
          value={transactions.total_count.toLocaleString()}
          sub="All wallet ledger entries in range"
          icon={Wallet}
        />
        <Stat
          label="Sales (Delivered)"
          value={formatNaira(sales.revenue_cents)}
          sub={`${sales.units.toLocaleString()} units across ${sales.campaigns.toLocaleString()} campaigns`}
          icon={Coins}
        />
        <Stat
          label="Task Partner Cost"
          value={formatNaira(sales.task_cost_cents)}
          sub="Owed to TaskFarm for delivered units"
          icon={Receipt}
        />
        <Stat
          label="Sales Margin"
          value={formatNaira(sales.gross_margin_cents)}
          sub={`${sales.gross_margin_percent}% of sales`}
          icon={TrendingUp}
          tone={signed(sales.gross_margin_cents)}
        />
        <Stat
          label="Platform Fees"
          value={formatNaira(profit.fee_revenue_cents)}
          sub="Commission charged on funding / spend"
          icon={Receipt}
          tone="text-primary"
        />
        <Stat
          label="VAT Collected"
          value={formatNaira(profit.tax_collected_cents)}
          sub="Owed to tax authority — not profit"
          icon={Receipt}
          tone="text-sky-600 dark:text-sky-400"
        />
      </div>

      {/* Price we sell at vs. price the task partner charges us. */}
      <div className="bg-card rounded-2xl border border-border p-6 shadow-xs space-y-4">
        <div className="pb-3 border-b border-border">
          <h2 className="text-base font-bold text-foreground">Pricing vs. Task Cost (per unit)</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Current price list: what advertisers pay, what the task partner charges us, and what we keep on each unit.
          </p>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className={th}>Service</TableHead>
                <TableHead className={`${th} text-right`}>We Sell At</TableHead>
                <TableHead className={`${th} text-right`}>Task Cost</TableHead>
                <TableHead className={`${th} text-right`}>We Keep / Unit</TableHead>
                <TableHead className={`${th} text-right`}>Margin</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pricing.map((p) => (
                <TableRow key={p.campaign_type_id} className="hover:bg-muted/30">
                  <TableCell className="text-xs font-bold text-foreground">
                    {p.display_name} <span className="font-medium text-muted-foreground">/ {p.unit_label}</span>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-bold">{formatNaira(p.selling_price_cents)}</TableCell>
                  <TableCell className="text-right font-mono text-xs text-muted-foreground">
                    {p.task_cost_cents === null ? 'Not synced' : formatNaira(p.task_cost_cents)}
                  </TableCell>
                  <TableCell
                    className={`text-right font-mono text-xs font-bold ${p.margin_per_unit_cents === null ? '' : signed(p.margin_per_unit_cents)}`}
                  >
                    {p.margin_per_unit_cents === null ? '—' : formatNaira(p.margin_per_unit_cents)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-bold">
                    {p.margin_percent === null ? '—' : `${p.margin_percent}%`}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* What actually sold in the period. */}
      <div className="bg-card rounded-2xl border border-border p-6 shadow-xs space-y-4">
        <div className="pb-3 border-b border-border">
          <h2 className="text-base font-bold text-foreground">Sales by Service</h2>
          <p className="text-xs text-muted-foreground mt-0.5">What was actually delivered in the selected dates.</p>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className={th}>Service</TableHead>
                <TableHead className={`${th} text-right`}>Units</TableHead>
                <TableHead className={`${th} text-right`}>Avg Sold At</TableHead>
                <TableHead className={`${th} text-right`}>Avg Task Cost</TableHead>
                <TableHead className={`${th} text-right`}>Sales</TableHead>
                <TableHead className={`${th} text-right`}>Task Cost</TableHead>
                <TableHead className={`${th} text-right`}>Margin</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {by_campaign_type.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-xs font-semibold text-muted-foreground">
                    No units delivered in this range.
                  </TableCell>
                </TableRow>
              ) : (
                by_campaign_type.map((r) => (
                  <TableRow key={r.campaign_type_id} className="hover:bg-muted/30">
                    <TableCell className="text-xs font-bold text-foreground">{r.display_name}</TableCell>
                    <TableCell className="text-right font-mono text-xs">{r.units.toLocaleString()}</TableCell>
                    <TableCell className="text-right font-mono text-xs">{formatNaira(r.avg_selling_price_cents)}</TableCell>
                    <TableCell className="text-right font-mono text-xs text-muted-foreground">
                      {formatNaira(r.avg_task_cost_cents)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-bold">{formatNaira(r.revenue_cents)}</TableCell>
                    <TableCell className="text-right font-mono text-xs text-muted-foreground">
                      {formatNaira(r.task_cost_cents)}
                    </TableCell>
                    <TableCell className={`text-right font-mono text-xs font-bold ${signed(r.margin_cents)}`}>
                      {formatNaira(r.margin_cents)} <span className="font-medium">({r.margin_percent}%)</span>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Transactions by type + daily profit. */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="bg-card rounded-2xl border border-border p-6 shadow-xs space-y-4">
          <div className="pb-3 border-b border-border">
            <h2 className="text-base font-bold text-foreground">Transactions by Type</h2>
            <p className="text-xs text-muted-foreground mt-0.5">{transactions.total_count.toLocaleString()} entries</p>
          </div>
          <ul className="divide-y divide-border">
            {transactions.by_type.map((t) => (
              <li key={t.type} className="flex items-center justify-between py-2 text-xs">
                <span className="font-semibold text-foreground">{TYPE_LABELS[t.type] ?? t.type}</span>
                <span className="text-right">
                  <span className="font-mono font-bold">{formatNaira(t.cents)}</span>
                  <span className="ml-2 text-muted-foreground">×{t.count.toLocaleString()}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="xl:col-span-2 bg-card rounded-2xl border border-border p-6 shadow-xs space-y-4">
          <div className="pb-3 border-b border-border">
            <h2 className="text-base font-bold text-foreground">Daily Profit</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Sales margin + platform fees, day by day.</p>
          </div>
          <div className="overflow-x-auto max-h-96">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className={th}>Date</TableHead>
                  <TableHead className={`${th} text-right`}>Funding</TableHead>
                  <TableHead className={`${th} text-right`}>Sales</TableHead>
                  <TableHead className={`${th} text-right`}>Task Cost</TableHead>
                  <TableHead className={`${th} text-right`}>Fees</TableHead>
                  <TableHead className={th}>Profit</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {series.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-xs font-semibold text-muted-foreground">
                      No activity in this range.
                    </TableCell>
                  </TableRow>
                ) : (
                  [...series].reverse().map((d) => (
                    <TableRow key={d.date} className="hover:bg-muted/30">
                      <TableCell className="font-mono text-xs font-bold">{d.date}</TableCell>
                      <TableCell className="text-right font-mono text-xs">{formatNaira(d.funding_cents)}</TableCell>
                      <TableCell className="text-right font-mono text-xs">{formatNaira(d.revenue_cents)}</TableCell>
                      <TableCell className="text-right font-mono text-xs text-muted-foreground">
                        {formatNaira(d.task_cost_cents)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">{formatNaira(d.fee_cents)}</TableCell>
                      <TableCell className="min-w-40">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 flex-1 rounded-full bg-muted overflow-hidden">
                            <div
                              className={`h-full rounded-full ${d.profit_cents < 0 ? 'bg-destructive' : 'bg-emerald-500'}`}
                              style={{ width: `${(Math.abs(d.profit_cents) / peak) * 100}%` }}
                            />
                          </div>
                          <span className={`font-mono text-xs font-bold ${signed(d.profit_cents)}`}>
                            {formatNaira(d.profit_cents)}
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </div>
  );
}
