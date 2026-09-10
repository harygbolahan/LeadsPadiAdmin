import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  Users,
  Building2,
  DollarSign,
  Receipt,
  ArrowUpRight,
  ShieldAlert,
  Megaphone,
  LifeBuoy,
  RotateCcw,
  AlertTriangle,
  Calendar,
  Layers,
  Activity
} from 'lucide-react';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { useDashboardSummary, useDashboardQueues, useRevenueByCampaignType } from '@/hooks/api/useDashboard';
import { Badge } from '@/components/ui/Badge';
import { formatNaira, formatDate } from '@/lib/formatters';

// ────────────────────────────────────────────────────────────────────────────
// Sub-components
// ────────────────────────────────────────────────────────────────────────────

interface KpiCardProps {
  label: string;
  value: string | number;
  sub: string;
  icon: React.ElementType;
}

function KpiCard({ label, value, sub, icon: Icon }: KpiCardProps) {
  return (
    <div className="rounded-xl bg-card border border-border p-5 flex flex-col justify-between gap-3 shadow-xs">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted text-muted-foreground shrink-0">
          <Icon className="h-4.5 w-4.5" />
        </span>
      </div>
      <div>
        <div className="text-2xl font-bold tracking-tight text-foreground">
          {value}
        </div>
        <p className="text-xs text-muted-foreground font-medium mt-1">
          {sub}
        </p>
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Main Page
// ────────────────────────────────────────────────────────────────────────────

export function DashboardPage() {
  const now = new Date();
  const today = now.toISOString().split('T')[0];
  const thirtyDaysAgoDate = new Date(now);
  thirtyDaysAgoDate.setDate(thirtyDaysAgoDate.getDate() - 30);
  const thirtyDaysAgo = thirtyDaysAgoDate.toISOString().split('T')[0];

  const [fromDate, setFromDate] = useState(thirtyDaysAgo);
  const [toDate, setToDate] = useState(today);
  const [dateError, setDateError] = useState('');

  const handleDateChange = (newFrom: string, newTo: string) => {
    setFromDate(newFrom);
    setToDate(newTo);
    setDateError('');

    if (newFrom && newTo) {
      const fromMs = new Date(newFrom).getTime();
      const toMs = new Date(newTo).getTime();
      const diffDays = Math.ceil((toMs - fromMs) / (1000 * 60 * 60 * 24));
      if (diffDays < 0) {
        setDateError('End date cannot be prior to start date.');
      } else if (diffDays > 366) {
        setDateError('Date range exceeds the maximum allowed cap of 366 days.');
      }
    }
  };

  const rangeValid = !dateError;
  const { data: summary } = useDashboardSummary(fromDate, rangeValid ? toDate : fromDate);
  const { data: queues } = useDashboardQueues();
  const { data: revenueByType } = useRevenueByCampaignType(fromDate, rangeValid ? toDate : fromDate);

  const canViewCampaigns = useAdminPermission('campaigns.view');
  const canReviewWithdrawals = useAdminPermission('withdrawals.review');
  const canManageSupport = useAdminPermission('support.manage');

  const pendingCampaigns = queues?.pending_campaigns?.items ?? [];
  const syncFailedCampaigns = queues?.sync_failed_campaigns?.items ?? [];
  const pendingWithdrawals = queues?.pending_withdrawals?.items ?? [];
  const openTickets = queues?.open_support_tickets?.items ?? [];

  const kpiCards: KpiCardProps[] = [
    {
      label: 'Completed Units',
      value: (summary?.completed_units ?? 0).toLocaleString(),
      sub: 'Actions in selected range',
      icon: TrendingUp,
    },
    {
      label: 'Total Spend',
      value: formatNaira(summary?.spend_cents),
      sub: 'Active campaign burn',
      icon: DollarSign,
    },
    {
      label: 'Active Advertisers',
      value: summary?.active_advertisers ?? 0,
      sub: 'Verified corporate accounts',
      icon: Building2,
    },
    {
      label: 'New Advertisers',
      value: `+${summary?.new_advertisers ?? 0}`,
      sub: 'Joined in selected range',
      icon: Users,
    },
    {
      label: 'Platform Fee Revenue',
      value: formatNaira(summary?.fee_revenue_cents),
      sub: 'Net platform margin',
      icon: Receipt,
    },
    {
      label: 'Tax Revenue (VAT)',
      value: formatNaira(summary?.tax_revenue_cents),
      sub: 'Collected tax liabilities',
      icon: Receipt,
    },
    {
      label: 'Funding Volume',
      value: formatNaira(summary?.funding_volume_cents),
      sub: 'Bank wire inflows',
      icon: ArrowUpRight,
    },
    {
      label: 'Withdrawal Volume',
      value: formatNaira(summary?.withdrawal_volume_cents),
      sub: 'Approved advertiser payouts',
      icon: RotateCcw,
    },
  ];

  return (
    <div className="space-y-6">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Executive Dashboard
          </h1>
          <p className="text-xs text-muted-foreground font-medium mt-0.5">
            Real-time platform metrics, financials, and operational queues.
          </p>
        </div>

        {/* Date Range Picker */}
        <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 shrink-0">
          <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            type="date"
            value={fromDate}
            onChange={(e) => handleDateChange(e.target.value, toDate)}
            className="bg-transparent text-xs font-semibold text-foreground focus:outline-none cursor-pointer"
          />
          <span className="text-xs text-muted-foreground font-bold">–</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => handleDateChange(fromDate, e.target.value)}
            className="bg-transparent text-xs font-semibold text-foreground focus:outline-none cursor-pointer"
          />
        </div>
      </div>

      {/* Date error */}
      {dateError && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs font-semibold text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{dateError}</span>
        </div>
      )}

      {/* ── KPI Grid ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card) => (
          <KpiCard key={card.label} {...card} />
        ))}
      </div>

      {/* ── Revenue by Campaign Type Table ── */}
      <div className="space-y-3">
        <div>
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <Layers className="w-4 h-4 text-primary" /> Revenue by Campaign Type
          </h2>
          <p className="text-xs text-muted-foreground font-medium mt-0.5">
            Advertiser gross burn vs. partner fulfillment cost and margin by service type.
          </p>
        </div>

        <div className="rounded-xl bg-card border border-border shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-muted-foreground uppercase font-bold text-[10px] tracking-wider">
                  <th className="text-left px-5 py-3">Campaign Service Type</th>
                  <th className="text-right px-5 py-3">Gross Revenue</th>
                  <th className="text-right px-5 py-3">Fulfillment Cost</th>
                  <th className="text-right px-5 py-3">Net Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(revenueByType?.by_campaign_type ?? []).length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-muted-foreground italic font-medium">
                      No revenue recorded for campaign types in the selected date range.
                    </td>
                  </tr>
                ) : (
                  revenueByType!.by_campaign_type.map((row) => (
                    <tr
                      key={row.campaign_type_id}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      <td className="px-5 py-3 font-semibold text-foreground">{row.display_name}</td>
                      <td className="px-5 py-3 text-right font-mono font-semibold text-foreground">{formatNaira(row.revenue_cents)}</td>
                      <td className="px-5 py-3 text-right font-mono text-semibold text-muted-foreground">{formatNaira(row.fulfillment_cost_cents)}</td>
                      <td
                        className={`px-5 py-3 text-right font-mono font-bold ${
                          row.margin_cents < 0 ? 'text-destructive' : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {formatNaira(row.margin_cents)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {revenueByType && (
                <tfoot>
                  <tr className="bg-muted/60 font-bold border-t-2 border-border text-foreground">
                    <td className="px-5 py-3 font-bold uppercase text-xs">Total Summary</td>
                    <td className="px-5 py-3 text-right font-mono font-bold">
                      {formatNaira(revenueByType.total_revenue_cents)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-bold text-muted-foreground">
                      {formatNaira(revenueByType.total_fulfillment_cost_cents)}
                    </td>
                    <td
                      className={`px-5 py-3 text-right font-mono font-bold ${
                        revenueByType.total_margin_cents < 0 ? 'text-destructive' : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {formatNaira(revenueByType.total_margin_cents)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </div>

      {/* ── Operational Attention Queues ── */}
      <div className="space-y-3">
        <div>
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary" /> Operational Action Queues
          </h2>
          <p className="text-xs text-muted-foreground font-medium mt-0.5">
            Work streams requiring admin approval or action.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Queue 1 — Pending Campaigns */}
          {canViewCampaigns && (
            <QueueCard
              icon={Megaphone}
              title="Pending Campaign Review"
              subtitle="Queued campaigns requiring moderation approval"
              badge={<Badge variant="warning">{queues?.pending_campaigns?.count ?? 0} Pending</Badge>}
              viewAllTo="/admin/campaigns?status=pending_review"
              viewAllLabel="View all pending campaigns"
              empty="No pending campaigns awaiting moderation."
            >
              {pendingCampaigns.map((campaign) => (
                <Link
                  key={campaign.uuid}
                  to={`/admin/campaigns/${campaign.uuid}`}
                  className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors text-xs group"
                >
                  <div className="truncate pr-2">
                    <span className="font-semibold text-foreground block truncate group-hover:text-primary transition-colors">{campaign.name}</span>
                    <span className="text-muted-foreground text-[11px]">
                      User #{campaign.user_id} · Created {formatDate(campaign.created_at)}
                    </span>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </Link>
              ))}
            </QueueCard>
          )}

          {/* Queue 2 — Sync-Failed */}
          {canViewCampaigns && (
            <QueueCard
              icon={ShieldAlert}
              title="Sync-Failed Dispatch Alerts"
              subtitle="Auto-retries every 15 min; budget auto-refunds if exhausted"
              badge={<Badge variant="destructive">{queues?.sync_failed_campaigns?.count ?? 0} Failed</Badge>}
              viewAllTo="/admin/campaigns/sync-failed"
              viewAllLabel="View all sync failures"
              empty="All platform sync engines running clean."
            >
              {syncFailedCampaigns.map((campaign) => (
                <Link
                  key={campaign.uuid}
                  to={`/admin/campaigns/${campaign.uuid}`}
                  className="flex items-center justify-between p-3 rounded-lg border border-destructive/20 bg-destructive/5 hover:bg-destructive/10 transition-colors text-xs"
                >
                  <div className="truncate pr-2">
                    <span className="font-semibold text-foreground block truncate">{campaign.name}</span>
                    <span className="text-muted-foreground text-[11px]">User #{campaign.user_id}</span>
                  </div>
                  <Badge variant="destructive">Retry Push</Badge>
                </Link>
              ))}
            </QueueCard>
          )}

          {/* Queue 3 — Pending Withdrawals */}
          {canReviewWithdrawals && (
            <QueueCard
              icon={Receipt}
              title="Pending Withdrawals & Refunds"
              subtitle="Advertiser payout authorization stream"
              badge={<Badge variant="info">{queues?.pending_withdrawals?.count ?? 0} Awaiting</Badge>}
              viewAllTo="/admin/withdrawals"
              viewAllLabel="View all withdrawals"
              empty="No withdrawal requests pending approval."
            >
              {pendingWithdrawals.map((withdrawal) => (
                <div
                  key={withdrawal.uuid}
                  className="flex items-center justify-between p-3 rounded-lg border border-border bg-background text-xs"
                >
                  <div>
                    <span className="font-semibold text-foreground block">Wallet #{withdrawal.wallet_id}</span>
                    <span className="text-muted-foreground text-[11px]">{formatDate(withdrawal.created_at)}</span>
                  </div>
                  <span className="font-bold font-mono text-foreground">{formatNaira(withdrawal.amount_cents)}</span>
                </div>
              ))}
            </QueueCard>
          )}

          {/* Queue 4 — Support Tickets */}
          {canManageSupport && (
            <QueueCard
              icon={LifeBuoy}
              title="Open Support Tickets"
              subtitle="Unresolved advertiser support requests"
              badge={<Badge variant="success">{queues?.open_support_tickets?.count ?? 0} Open</Badge>}
              viewAllTo="/admin/support-tickets"
              viewAllLabel="View all support tickets"
              empty="All support tickets resolved."
            >
              {openTickets.map((ticket) => (
                <Link
                  key={ticket.uuid}
                  to={`/admin/support-tickets/${ticket.uuid}`}
                  className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors text-xs group"
                >
                  <div className="truncate pr-2">
                    <span className="font-semibold text-foreground block truncate group-hover:text-primary transition-colors">{ticket.subject}</span>
                    <span className="text-muted-foreground text-[11px]">User #{ticket.opened_by_user_id}</span>
                  </div>
                  <Badge variant={ticket.priority === 'urgent' ? 'destructive' : 'warning'}>
                    {ticket.priority}
                  </Badge>
                </Link>
              ))}
            </QueueCard>
          )}
        </div>
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Queue Card wrapper
// ────────────────────────────────────────────────────────────────────────────

interface QueueCardProps {
  icon: React.ElementType;
  title: string;
  subtitle: string;
  badge: React.ReactNode;
  viewAllTo: string;
  viewAllLabel: string;
  empty: string;
  children: React.ReactNode;
}

function QueueCard({
  icon: Icon,
  title,
  subtitle,
  badge,
  viewAllTo,
  viewAllLabel,
  empty,
  children,
}: QueueCardProps) {
  const hasItems = Array.isArray(children)
    ? children.some(Boolean)
    : Boolean(children);

  return (
    <div className="rounded-xl bg-card border border-border shadow-xs flex flex-col">
      {/* Card header */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-border">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-muted-foreground shrink-0">
            <Icon className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-xs font-bold text-foreground">{title}</h3>
            <p className="text-[11px] text-muted-foreground font-medium">{subtitle}</p>
          </div>
        </div>
        {badge}
      </div>

      {/* Items */}
      <div className="flex-1 px-4 py-3 space-y-2">
        {hasItems ? (
          children
        ) : (
          <p className="text-xs text-muted-foreground italic py-4 text-center font-medium">{empty}</p>
        )}
      </div>

      {/* Footer link */}
      <div className="px-4 pb-3 pt-2 border-t border-border">
        <Link
          to={viewAllTo}
          className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
        >
          {viewAllLabel} →
        </Link>
      </div>
    </div>
  );
}
