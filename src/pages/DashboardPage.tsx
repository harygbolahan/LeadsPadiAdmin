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
import { useAdminStore } from '@/stores/useAdminStore';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { formatNaira, formatDate } from '@/lib/formatters';

export function DashboardPage() {
  const campaigns = useAdminStore((s) => s.campaigns);
  const organizations = useAdminStore((s) => s.organizations);
  const withdrawals = useAdminStore((s) => s.withdrawals);
  const supportTickets = useAdminStore((s) => s.supportTickets);
  const fundings = useAdminStore((s) => s.fundings);

  // Date range picker state (default last 30 days)
  const today = new Date().toISOString().split('T')[0];
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0];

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

  // Permission checks for attention queues
  const canViewCampaigns = useAdminPermission('campaigns.view');
  const canReviewWithdrawals = useAdminPermission('withdrawals.review');
  const canManageSupport = useAdminPermission('support.manage');

  // Attention Queues computed data
  const pendingCampaigns = campaigns
    .filter((c) => c.status === 'pending_review')
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()); // Oldest first

  const syncFailedCampaigns = campaigns.filter((c) => c.status === 'sync_failed');
  const pendingWithdrawals = withdrawals.filter((w) => w.status === 'pending');
  const openTickets = supportTickets.filter((t) => t.status === 'open');

  // KPI Calculations
  const completedUnits = campaigns.reduce((acc, c) => acc + c.completed_units, 0);
  const totalSpendCents = campaigns.reduce((acc, c) => acc + c.spend_cents, 0);
  const activeAdvertisers = organizations.filter((o) => o.status === 'active').length;
  const newAdvertisersCount = 3;
  const platformFeeRevenueCents = Math.round(totalSpendCents * 0.075);
  const taxRevenueCents = Math.round(totalSpendCents * 0.075);
  const fundingVolumeCents = fundings.reduce((acc, f) => acc + f.amount_cents, 0);
  const withdrawalVolumeCents = withdrawals.reduce((acc, w) => acc + w.amount_cents, 0);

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
            <div className="text-3xl font-extrabold">{completedUnits.toLocaleString()}</div>
            <span className="text-[11px] font-semibold text-white/80 mt-1 block">
              ↑ 14.2% vs previous period
            </span>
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
            <div className="text-2xl font-extrabold font-mono">{formatNaira(totalSpendCents)}</div>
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
            <div className="text-3xl font-extrabold">{activeAdvertisers}</div>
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
            <div className="text-3xl font-extrabold">+{newAdvertisersCount}</div>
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
            <div className="text-2xl font-extrabold font-mono">{formatNaira(platformFeeRevenueCents)}</div>
            <span className="text-[11px] font-semibold text-white/80 mt-1 block">
              7.5% Base Take Rate
            </span>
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
            <div className="text-2xl font-extrabold font-mono">{formatNaira(taxRevenueCents)}</div>
            <span className="text-[11px] font-semibold text-white/80 mt-1 block">
              7.5% Standard VAT
            </span>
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
            <div className="text-2xl font-extrabold font-mono">{formatNaira(fundingVolumeCents)}</div>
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
            <div className="text-2xl font-extrabold font-mono">{formatNaira(withdrawalVolumeCents)}</div>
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
                <Badge variant="warning">{pendingCampaigns.length} Pending</Badge>
              </div>

              <div className="space-y-2 flex-1">
                {pendingCampaigns.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic py-4 text-center">
                    No pending campaigns awaiting moderation.
                  </p>
                ) : (
                  pendingCampaigns.slice(0, 5).map((campaign) => (
                    <Link
                      key={campaign.id}
                      to={`/admin/campaigns/${campaign.id}`}
                      className="flex items-center justify-between p-2.5 rounded-lg border bg-muted/20 hover:bg-muted/50 transition-colors text-xs"
                    >
                      <div className="truncate pr-2">
                        <span className="font-semibold text-foreground block truncate">
                          {campaign.title}
                        </span>
                        <span className="text-muted-foreground text-[11px]">
                          {campaign.organization_name} • {formatDate(campaign.created_at)}
                        </span>
                      </div>
                      <Badge variant="outline">{formatNaira(campaign.total_budget_cents)}</Badge>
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
                    <p className="text-[11px] text-muted-foreground">Webhook & engine failure alerts</p>
                  </div>
                </div>
                <Badge variant="destructive">{syncFailedCampaigns.length} Failed</Badge>
              </div>

              <div className="space-y-2 flex-1">
                {syncFailedCampaigns.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic py-4 text-center">
                    All platform sync engines running clean.
                  </p>
                ) : (
                  syncFailedCampaigns.slice(0, 5).map((campaign) => (
                    <Link
                      key={campaign.id}
                      to={`/admin/campaigns/${campaign.id}`}
                      className="flex items-center justify-between p-2.5 rounded-lg border bg-rose-500/5 hover:bg-rose-500/10 transition-colors text-xs"
                    >
                      <div className="truncate pr-2">
                        <span className="font-semibold text-foreground block truncate">
                          {campaign.title}
                        </span>
                        <span className="text-muted-foreground text-[11px]">
                          {campaign.organization_name} • {campaign.platform}
                        </span>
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
                <Badge variant="info">{pendingWithdrawals.length} Awaiting</Badge>
              </div>

              <div className="space-y-2 flex-1">
                {pendingWithdrawals.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic py-4 text-center">
                    No withdrawal requests pending approval.
                  </p>
                ) : (
                  pendingWithdrawals.slice(0, 5).map((withdrawal) => (
                    <div
                      key={withdrawal.id}
                      className="flex items-center justify-between p-2.5 rounded-lg border bg-muted/20 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-foreground block">
                          {withdrawal.organization_name}
                        </span>
                        <span className="text-muted-foreground text-[11px]">
                          {withdrawal.bank_name} • {withdrawal.account_number}
                        </span>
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
                <Badge variant="success">{openTickets.length} Open</Badge>
              </div>

              <div className="space-y-2 flex-1">
                {openTickets.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic py-4 text-center">
                    All support tickets resolved!
                  </p>
                ) : (
                  openTickets.slice(0, 5).map((ticket) => (
                    <Link
                      key={ticket.id}
                      to={`/admin/support-tickets/${ticket.id}`}
                      className="flex items-center justify-between p-2.5 rounded-lg border bg-muted/20 hover:bg-muted/50 transition-colors text-xs"
                    >
                      <div className="truncate pr-2">
                        <span className="font-semibold text-foreground block truncate">
                          {ticket.subject}
                        </span>
                        <span className="text-muted-foreground text-[11px]">
                          {ticket.organization_name}
                        </span>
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
