import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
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
  iconBg: string;
  iconColor: string;
  hero?: boolean;
}

function KpiCard({ label, value, sub, icon: Icon, iconBg, iconColor, hero }: KpiCardProps) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 16 },
        show: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 260, damping: 20 } },
      }}
      whileHover={{ y: -2, transition: { duration: 0.15 } }}
      className={
        hero
          ? 'rounded-2xl bg-gradient-to-br from-[#5C4FCB] to-[#3D31A8] text-white p-5 shadow-card-lg flex flex-col gap-3 cursor-default'
          : 'rounded-2xl bg-card border border-border p-5 shadow-card hover:shadow-card-hover transition-shadow duration-200 flex flex-col gap-3 cursor-default'
      }
    >
      <div className="flex items-center justify-between">
        <span className={`text-xs font-semibold uppercase tracking-wider ${hero ? 'text-white/70' : 'text-muted-foreground'}`}>
          {label}
        </span>
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-xl ${hero ? 'bg-white/15' : iconBg}`}
        >
          <Icon className={`h-4 w-4 ${hero ? 'text-white' : iconColor}`} />
        </span>
      </div>
      <div>
        <div className={`text-2xl font-extrabold tracking-tight ${hero ? 'text-white' : 'text-foreground'}`}>
          {value}
        </div>
        <p className={`text-[11px] mt-1 font-medium ${hero ? 'text-white/60' : 'text-muted-foreground'}`}>
          {sub}
        </p>
      </div>
    </motion.div>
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
      sub: 'In selected range',
      icon: TrendingUp,
      iconBg: 'bg-primary/10',
      iconColor: 'text-primary',
      hero: true,
    },
    {
      label: 'Total Spend',
      value: formatNaira(summary?.spend_cents),
      sub: 'Active campaign burn',
      icon: DollarSign,
      iconBg: 'bg-emerald-500/10',
      iconColor: 'text-emerald-600',
    },
    {
      label: 'Active Advertisers',
      value: summary?.active_advertisers ?? 0,
      sub: 'Verified corporate orgs',
      icon: Building2,
      iconBg: 'bg-violet-500/10',
      iconColor: 'text-violet-600',
    },
    {
      label: 'New Advertisers',
      value: `+${summary?.new_advertisers ?? 0}`,
      sub: 'Joined in selected range',
      icon: Users,
      iconBg: 'bg-cyan-500/10',
      iconColor: 'text-cyan-600',
    },
    {
      label: 'Platform Fee Revenue',
      value: formatNaira(summary?.fee_revenue_cents),
      sub: 'In selected range',
      icon: Receipt,
      iconBg: 'bg-teal-500/10',
      iconColor: 'text-teal-600',
    },
    {
      label: 'Tax Revenue (VAT)',
      value: formatNaira(summary?.tax_revenue_cents),
      sub: 'In selected range',
      icon: Receipt,
      iconBg: 'bg-sky-500/10',
      iconColor: 'text-sky-600',
    },
    {
      label: 'Funding Volume',
      value: formatNaira(summary?.funding_volume_cents),
      sub: 'Bank wire inflows',
      icon: ArrowUpRight,
      iconBg: 'bg-blue-500/10',
      iconColor: 'text-blue-600',
    },
    {
      label: 'Withdrawal Volume',
      value: formatNaira(summary?.withdrawal_volume_cents),
      sub: 'Approved payouts',
      icon: RotateCcw,
      iconBg: 'bg-amber-500/10',
      iconColor: 'text-amber-600',
    },
  ];

  return (
    <div className="space-y-8">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Executive Dashboard
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time platform KPIs, financials & operational queues.
          </p>
        </div>

        {/* Date Range Picker */}
        <div className="flex items-center gap-2 rounded-xl border border-border bg-card shadow-card px-4 py-2.5 self-start">
          <Calendar className="h-4 w-4 text-primary shrink-0" />
          <input
            type="date"
            value={fromDate}
            onChange={(e) => handleDateChange(e.target.value, toDate)}
            className="bg-transparent text-xs font-medium text-foreground focus:outline-none cursor-pointer"
          />
          <span className="text-xs text-muted-foreground">–</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => handleDateChange(fromDate, e.target.value)}
            className="bg-transparent text-xs font-medium text-foreground focus:outline-none cursor-pointer"
          />
        </div>
      </div>

      {/* Date error */}
      {dateError && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/8 p-4 text-xs font-semibold text-rose-600 dark:text-rose-400">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{dateError}</span>
        </div>
      )}

      {/* ── KPI Cards ── */}
      <motion.div
        variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.06 } } }}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {kpiCards.map((card) => (
          <KpiCard key={card.label} {...card} />
        ))}
      </motion.div>

      {/* ── Revenue by Campaign Type ── */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-foreground">Revenue by Campaign Type</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Advertiser revenue vs. fulfillment partner payout for delivered units, by campaign type, in the selected range.
          </p>
        </div>

        <div className="rounded-2xl bg-card border border-border shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left font-semibold text-muted-foreground uppercase tracking-wide px-5 py-3">Campaign Type</th>
                  <th className="text-right font-semibold text-muted-foreground uppercase tracking-wide px-5 py-3">Revenue</th>
                  <th className="text-right font-semibold text-muted-foreground uppercase tracking-wide px-5 py-3">Fulfillment Cost</th>
                  <th className="text-right font-semibold text-muted-foreground uppercase tracking-wide px-5 py-3">Margin</th>
                </tr>
              </thead>
              <tbody>
                {(revenueByType?.by_campaign_type ?? []).length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-muted-foreground italic">
                      No revenue recorded for campaign types in the selected range.
                    </td>
                  </tr>
                ) : (
                  revenueByType!.by_campaign_type.map((row) => (
                    <tr
                      key={row.campaign_type_id}
                      className="border-b border-border last:border-b-0 hover:bg-muted/20 transition-colors"
                    >
                      <td className="px-5 py-3 font-semibold text-foreground">{row.display_name}</td>
                      <td className="px-5 py-3 text-right font-mono font-bold text-foreground">{formatNaira(row.revenue_cents)}</td>
                      <td className="px-5 py-3 text-right font-mono font-bold text-foreground">{formatNaira(row.fulfillment_cost_cents)}</td>
                      <td
                        className={`px-5 py-3 text-right font-mono font-bold ${
                          row.margin_cents < 0 ? 'text-rose-600' : 'text-emerald-600'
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
                  <tr className="bg-muted/30 border-t-2 border-border">
                    <td className="px-5 py-3 font-bold text-foreground">Total</td>
                    <td className="px-5 py-3 text-right font-mono font-extrabold text-foreground">
                      {formatNaira(revenueByType.total_revenue_cents)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-extrabold text-foreground">
                      {formatNaira(revenueByType.total_fulfillment_cost_cents)}
                    </td>
                    <td
                      className={`px-5 py-3 text-right font-mono font-extrabold ${
                        revenueByType.total_margin_cents < 0 ? 'text-rose-600' : 'text-emerald-600'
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
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-foreground">Operational Attention Queues</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Permission-gated work streams requiring admin moderation or review.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Queue 1 — Pending Campaigns */}
          {canViewCampaigns && (
            <QueueCard
              icon={Megaphone}
              iconBg="bg-amber-500/10"
              iconColor="text-amber-600"
              title="Pending Campaigns"
              subtitle="Sorted oldest first"
              badge={<Badge variant="warning">{queues?.pending_campaigns?.count ?? 0} Pending</Badge>}
              viewAllTo="/admin/campaigns?status=pending_review"
              viewAllLabel="View all pending campaigns"
              empty="No pending campaigns awaiting moderation."
            >
              {pendingCampaigns.map((campaign) => (
                <Link
                  key={campaign.uuid}
                  to={`/admin/campaigns/${campaign.uuid}`}
                  className="flex items-center justify-between p-3 rounded-xl border border-border hover:bg-muted/40 transition-colors text-xs"
                >
                  <div className="truncate pr-2">
                    <span className="font-semibold text-foreground block truncate">{campaign.name}</span>
                    <span className="text-muted-foreground text-[11px]">
                      User #{campaign.user_id} · {formatDate(campaign.created_at)}
                    </span>
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                </Link>
              ))}
            </QueueCard>
          )}

          {/* Queue 2 — Sync-Failed */}
          {canViewCampaigns && (
            <QueueCard
              icon={ShieldAlert}
              iconBg="bg-rose-500/10"
              iconColor="text-rose-600"
              title="Sync-Failed Campaigns"
              subtitle="Integration push failure alerts"
              badge={<Badge variant="destructive">{queues?.sync_failed_campaigns?.count ?? 0} Failed</Badge>}
              viewAllTo="/admin/campaigns/sync-failed"
              viewAllLabel="View all sync failures"
              empty="All platform sync engines running clean."
            >
              {syncFailedCampaigns.map((campaign) => (
                <Link
                  key={campaign.uuid}
                  to={`/admin/campaigns/${campaign.uuid}`}
                  className="flex items-center justify-between p-3 rounded-xl border border-rose-500/20 bg-rose-500/5 hover:bg-rose-500/10 transition-colors text-xs"
                >
                  <div className="truncate pr-2">
                    <span className="font-semibold text-foreground block truncate">{campaign.name}</span>
                    <span className="text-muted-foreground text-[11px]">User #{campaign.user_id}</span>
                  </div>
                  <Badge variant="destructive">Retry</Badge>
                </Link>
              ))}
            </QueueCard>
          )}

          {/* Queue 3 — Pending Withdrawals */}
          {canReviewWithdrawals && (
            <QueueCard
              icon={Receipt}
              iconBg="bg-sky-500/10"
              iconColor="text-sky-600"
              title="Pending Withdrawals"
              subtitle="Payout authorization stream"
              badge={<Badge variant="info">{queues?.pending_withdrawals?.count ?? 0} Awaiting</Badge>}
              viewAllTo="/admin/withdrawals"
              viewAllLabel="View all withdrawals"
              empty="No withdrawal requests pending approval."
            >
              {pendingWithdrawals.map((withdrawal) => (
                <div
                  key={withdrawal.uuid}
                  className="flex items-center justify-between p-3 rounded-xl border border-border bg-transparent text-xs"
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
              iconBg="bg-emerald-500/10"
              iconColor="text-emerald-600"
              title="Open Support Tickets"
              subtitle="Unresolved advertiser tickets"
              badge={<Badge variant="success">{queues?.open_support_tickets?.count ?? 0} Open</Badge>}
              viewAllTo="/admin/support-tickets"
              viewAllLabel="View all support tickets"
              empty="All support tickets resolved!"
            >
              {openTickets.map((ticket) => (
                <Link
                  key={ticket.uuid}
                  to={`/admin/support-tickets/${ticket.uuid}`}
                  className="flex items-center justify-between p-3 rounded-xl border border-border hover:bg-muted/40 transition-colors text-xs"
                >
                  <div className="truncate pr-2">
                    <span className="font-semibold text-foreground block truncate">{ticket.subject}</span>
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
  iconBg: string;
  iconColor: string;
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
  iconBg,
  iconColor,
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
    <div className="rounded-2xl bg-card border border-border shadow-card flex flex-col">
      {/* Card header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <div className="flex items-center gap-3">
          <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${iconBg}`}>
            <Icon className={`h-4.5 w-4.5 ${iconColor}`} />
          </span>
          <div>
            <h3 className="text-sm font-bold text-foreground">{title}</h3>
            <p className="text-[11px] text-muted-foreground">{subtitle}</p>
          </div>
        </div>
        {badge}
      </div>

      {/* Items */}
      <div className="flex-1 px-5 py-4 space-y-2">
        {hasItems ? (
          children
        ) : (
          <p className="text-xs text-muted-foreground italic py-6 text-center">{empty}</p>
        )}
      </div>

      {/* Footer link */}
      <div className="px-5 pb-4 pt-2 border-t border-border">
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
