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
  Sparkles,
} from 'lucide-react';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { useDashboardSummary, useDashboardQueues } from '@/hooks/api/useDashboard';
import { Badge } from '@/components/ui/Badge';
import { formatNaira, formatDate } from '@/lib/formatters';

export function DashboardPage() {
  // Date range picker state (default last 30 days) — clamped to <=366 days client-side
  // since the backend's own range-cap error on this endpoint carries no `error_code`.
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

  // Permission checks for attention queues (server also filters `queues` per-caller,
  // so these are purely for section headers/empty-state text, not access control)
  const canViewCampaigns = useAdminPermission('campaigns.view');
  const canReviewWithdrawals = useAdminPermission('withdrawals.review');
  const canManageSupport = useAdminPermission('support.manage');

  const pendingCampaigns = queues?.pending_campaigns?.items ?? [];
  const syncFailedCampaigns = queues?.sync_failed_campaigns?.items ?? [];
  const pendingWithdrawals = queues?.pending_withdrawals?.items ?? [];
  const openTickets = queues?.open_support_tickets?.items ?? [];

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.06 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 260, damping: 20 } },
  };

  return (
    <div className="space-y-8">
      {/* Header & Date Range Picker */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            Executive Dashboard
            <Sparkles className="h-5 w-5 text-primary animate-pulse" />
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time platform KPIs, financial totals, and operational attention queues.
          </p>
        </div>

        {/* Date Range Picker */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 rounded-xl border bg-card p-3 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <Calendar className="h-4 w-4 text-primary" />
            <span>Range:</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => handleDateChange(e.target.value, toDate)}
              className="rounded-md border bg-background px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <span className="text-xs text-muted-foreground">to</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => handleDateChange(fromDate, e.target.value)}
              className="rounded-md border bg-background px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>
      </div>

      {/* Date Validation Error Alert */}
      {dateError && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs font-semibold text-rose-600 dark:text-rose-400">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <span>{dateError}</span>
        </div>
      )}

      {/* Solid Color KPI Cards Grid (8 Cards with Framer Motion Stagger) */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {/* Card 1: Completed Units (Solid Deep Primary Indigo) */}
        <motion.div
          variants={itemVariants}
          whileHover={{ y: -3, transition: { duration: 0.15 } }}
          className="rounded-2xl bg-gradient-to-br from-[#5C4FCB] to-[#493DB3] text-white p-5 shadow-lg shadow-primary/20 border border-primary/30 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between opacity-90">
            <span className="text-xs font-bold uppercase tracking-wider">Completed Units</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20 backdrop-blur-xs">
              <TrendingUp className="h-4 w-4 text-white" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold">{(summary?.completed_units ?? 0).toLocaleString()}</div>
            <span className="text-[11px] font-semibold text-white/80 mt-1 block">In selected range</span>
          </div>
        </motion.div>

        {/* Card 2: Total Spend (Solid Emerald) */}
        <motion.div
          variants={itemVariants}
          whileHover={{ y: -3, transition: { duration: 0.15 } }}
          className="rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-700 text-white p-5 shadow-lg shadow-emerald-600/20 border border-emerald-500/30 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between opacity-90">
            <span className="text-xs font-bold uppercase tracking-wider">Total Spend</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20 backdrop-blur-xs">
              <DollarSign className="h-4 w-4 text-white" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-extrabold font-mono">{formatNaira(summary?.spend_cents)}</div>
            <span className="text-[11px] font-semibold text-white/80 mt-1 block">
              Active Campaign Burn
            </span>
          </div>
        </motion.div>

        {/* Card 3: Active Advertisers (Solid Violet) */}
        <motion.div
          variants={itemVariants}
          whileHover={{ y: -3, transition: { duration: 0.15 } }}
          className="rounded-2xl bg-gradient-to-br from-violet-600 to-violet-700 text-white p-5 shadow-lg shadow-violet-600/20 border border-violet-500/30 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between opacity-90">
            <span className="text-xs font-bold uppercase tracking-wider">Active Advertisers</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20 backdrop-blur-xs">
              <Building2 className="h-4 w-4 text-white" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold">{summary?.active_advertisers ?? 0}</div>
            <span className="text-[11px] font-semibold text-white/80 mt-1 block">
              Verified Corporate Orgs
            </span>
          </div>
        </motion.div>

        {/* Card 4: New Advertisers (Solid Cyan) */}
        <motion.div
          variants={itemVariants}
          whileHover={{ y: -3, transition: { duration: 0.15 } }}
          className="rounded-2xl bg-gradient-to-br from-cyan-600 to-cyan-700 text-white p-5 shadow-lg shadow-cyan-600/20 border border-cyan-500/30 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between opacity-90">
            <span className="text-xs font-bold uppercase tracking-wider">New Advertisers</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20 backdrop-blur-xs">
              <Users className="h-4 w-4 text-white" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold">+{summary?.new_advertisers ?? 0}</div>
            <span className="text-[11px] font-semibold text-white/80 mt-1 block">
              Joined in selected range
            </span>
          </div>
        </motion.div>

        {/* Card 5: Platform Fee Revenue (Solid Teal) */}
        <motion.div
          variants={itemVariants}
          whileHover={{ y: -3, transition: { duration: 0.15 } }}
          className="rounded-2xl bg-gradient-to-br from-teal-600 to-teal-700 text-white p-5 shadow-lg shadow-teal-600/20 border border-teal-500/30 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between opacity-90">
            <span className="text-xs font-bold uppercase tracking-wider">Platform Fee Revenue</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20 backdrop-blur-xs">
              <Receipt className="h-4 w-4 text-white" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-extrabold font-mono">{formatNaira(summary?.fee_revenue_cents)}</div>
            <span className="text-[11px] font-semibold text-white/80 mt-1 block">In selected range</span>
          </div>
        </motion.div>

        {/* Card 6: Tax Revenue (Solid Sky) */}
        <motion.div
          variants={itemVariants}
          whileHover={{ y: -3, transition: { duration: 0.15 } }}
          className="rounded-2xl bg-gradient-to-br from-sky-600 to-sky-700 text-white p-5 shadow-lg shadow-sky-600/20 border border-sky-500/30 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between opacity-90">
            <span className="text-xs font-bold uppercase tracking-wider">Tax Revenue (VAT)</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20 backdrop-blur-xs">
              <Receipt className="h-4 w-4 text-white" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-extrabold font-mono">{formatNaira(summary?.tax_revenue_cents)}</div>
            <span className="text-[11px] font-semibold text-white/80 mt-1 block">In selected range</span>
          </div>
        </motion.div>

        {/* Card 7: Funding Volume (Solid Blue) */}
        <motion.div
          variants={itemVariants}
          whileHover={{ y: -3, transition: { duration: 0.15 } }}
          className="rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 text-white p-5 shadow-lg shadow-blue-600/20 border border-blue-500/30 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between opacity-90">
            <span className="text-xs font-bold uppercase tracking-wider">Funding Volume</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20 backdrop-blur-xs">
              <ArrowUpRight className="h-4 w-4 text-white" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-extrabold font-mono">{formatNaira(summary?.funding_volume_cents)}</div>
            <span className="text-[11px] font-semibold text-white/80 mt-1 block">
              Bank Wire Inflows
            </span>
          </div>
        </motion.div>

        {/* Card 8: Withdrawal Volume (Solid Amber) */}
        <motion.div
          variants={itemVariants}
          whileHover={{ y: -3, transition: { duration: 0.15 } }}
          className="rounded-2xl bg-gradient-to-br from-amber-600 to-amber-700 text-white p-5 shadow-lg shadow-amber-600/20 border border-amber-500/30 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between opacity-90">
            <span className="text-xs font-bold uppercase tracking-wider">Withdrawal Volume</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20 backdrop-blur-xs">
              <RotateCcw className="h-4 w-4 text-white" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-extrabold font-mono">{formatNaira(summary?.withdrawal_volume_cents)}</div>
            <span className="text-[11px] font-semibold text-white/80 mt-1 block">
              Approved Payouts
            </span>
          </div>
        </motion.div>
      </motion.div>

      {/* Operational Attention Queues Panel */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-foreground">Operational Attention Queues</h2>
          <p className="text-xs text-muted-foreground">
            Permission-gated work streams requiring admin moderation, review, or resolution.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Queue 1: Pending Campaigns */}
          {canViewCampaigns && (
            <div className="rounded-2xl border bg-card p-6 shadow-xs flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between border-b pb-4">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                    <Megaphone className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground text-sm">Pending Campaigns</h3>
                    <p className="text-[11px] text-muted-foreground">Sorted oldest first</p>
                  </div>
                </div>
                <Badge variant="warning">{queues?.pending_campaigns?.count ?? 0} Pending</Badge>
              </div>

              <div className="space-y-2 flex-1">
                {pendingCampaigns.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic py-4 text-center">
                    No pending campaigns awaiting moderation.
                  </p>
                ) : (
                  pendingCampaigns.map((campaign) => (
                    <Link
                      key={campaign.uuid}
                      to={`/admin/campaigns/${campaign.uuid}`}
                      className="flex items-center justify-between p-2.5 rounded-lg border bg-muted/20 hover:bg-muted/50 transition-colors text-xs"
                    >
                      <div className="truncate pr-2">
                        <span className="font-semibold text-foreground block truncate">{campaign.name}</span>
                        <span className="text-muted-foreground text-[11px]">
                          Org #{campaign.organization_id} • {formatDate(campaign.created_at)}
                        </span>
                      </div>
                    </Link>
                  ))
                )}
              </div>

              <div className="border-t pt-3 text-right">
                <Link
                  to="/admin/campaigns?status=pending_review"
                  className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
                >
                  View all pending campaigns →
                </Link>
              </div>
            </div>
          )}

          {/* Queue 2: Sync-Failed Campaigns */}
          {canViewCampaigns && (
            <div className="rounded-2xl border bg-card p-6 shadow-xs flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between border-b pb-4">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
                    <ShieldAlert className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground text-sm">Sync-Failed Campaigns</h3>
                    <p className="text-[11px] text-muted-foreground">Integration push failure alerts</p>
                  </div>
                </div>
                <Badge variant="destructive">{queues?.sync_failed_campaigns?.count ?? 0} Failed</Badge>
              </div>

              <div className="space-y-2 flex-1">
                {syncFailedCampaigns.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic py-4 text-center">
                    All platform sync engines running clean.
                  </p>
                ) : (
                  syncFailedCampaigns.map((campaign) => (
                    <Link
                      key={campaign.uuid}
                      to={`/admin/campaigns/${campaign.uuid}`}
                      className="flex items-center justify-between p-2.5 rounded-lg border bg-rose-500/5 hover:bg-rose-500/10 transition-colors text-xs"
                    >
                      <div className="truncate pr-2">
                        <span className="font-semibold text-foreground block truncate">{campaign.name}</span>
                        <span className="text-muted-foreground text-[11px]">Org #{campaign.organization_id}</span>
                      </div>
                      <Badge variant="destructive">Retry Needed</Badge>
                    </Link>
                  ))
                )}
              </div>

              <div className="border-t pt-3 text-right">
                <Link
                  to="/admin/campaigns/sync-failed"
                  className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
                >
                  View all sync failures →
                </Link>
              </div>
            </div>
          )}

          {/* Queue 3: Pending Withdrawals */}
          {canReviewWithdrawals && (
            <div className="rounded-2xl border bg-card p-6 shadow-xs flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between border-b pb-4">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
                    <Receipt className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground text-sm">Pending Withdrawals</h3>
                    <p className="text-[11px] text-muted-foreground">Payout authorization stream</p>
                  </div>
                </div>
                <Badge variant="info">{queues?.pending_withdrawals?.count ?? 0} Awaiting</Badge>
              </div>

              <div className="space-y-2 flex-1">
                {pendingWithdrawals.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic py-4 text-center">
                    No withdrawal requests pending approval.
                  </p>
                ) : (
                  pendingWithdrawals.map((withdrawal) => (
                    <div
                      key={withdrawal.uuid}
                      className="flex items-center justify-between p-2.5 rounded-lg border bg-muted/20 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-foreground block">Wallet #{withdrawal.wallet_id}</span>
                        <span className="text-muted-foreground text-[11px]">{formatDate(withdrawal.created_at)}</span>
                      </div>
                      <span className="font-bold font-mono text-foreground">
                        {formatNaira(withdrawal.amount_cents)}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="border-t pt-3 text-right">
                <Link
                  to="/admin/withdrawals"
                  className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
                >
                  View all withdrawals →
                </Link>
              </div>
            </div>
          )}

          {/* Queue 4: Open Support Tickets */}
          {canManageSupport && (
            <div className="rounded-2xl border bg-card p-6 shadow-xs flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between border-b pb-4">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <LifeBuoy className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground text-sm">Open Support Tickets</h3>
                    <p className="text-[11px] text-muted-foreground">Unresolved advertiser tickets</p>
                  </div>
                </div>
                <Badge variant="success">{queues?.open_support_tickets?.count ?? 0} Open</Badge>
              </div>

              <div className="space-y-2 flex-1">
                {openTickets.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic py-4 text-center">
                    All support tickets resolved!
                  </p>
                ) : (
                  openTickets.map((ticket) => (
                    <Link
                      key={ticket.uuid}
                      to={`/admin/support-tickets/${ticket.uuid}`}
                      className="flex items-center justify-between p-2.5 rounded-lg border bg-muted/20 hover:bg-muted/50 transition-colors text-xs"
                    >
                      <div className="truncate pr-2">
                        <span className="font-semibold text-foreground block truncate">{ticket.subject}</span>
                        <span className="text-muted-foreground text-[11px]">Org #{ticket.organization_id}</span>
                      </div>
                      <Badge variant={ticket.priority === 'urgent' ? 'destructive' : 'warning'}>
                        {ticket.priority}
                      </Badge>
                    </Link>
                  ))
                )}
              </div>

              <div className="border-t pt-3 text-right">
                <Link
                  to="/admin/support-tickets"
                  className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
                >
                  View all support tickets →
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
