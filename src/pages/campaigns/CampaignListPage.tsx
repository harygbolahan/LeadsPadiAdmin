import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Megaphone,
  Search,
  ArrowUpDown,
  Eye,
  ShieldAlert,
  Clock,
  DollarSign,
  Layers,
  X,
  Filter,
  ArrowRight,
  Zap,
  ChevronRight,
  Trash2,
} from 'lucide-react';
import { useCampaignsList, useDeleteCampaign } from '@/hooks/api/useCampaigns';
import { useDashboardQueues } from '@/hooks/api/useDashboard';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { OffsetPagination } from '@/components/ui/Pagination';
import { formatNaira, formatDate } from '@/lib/formatters';
import type { Campaign, CampaignStatus } from '@/types/admin';

const TERMINAL_STATUSES: CampaignStatus[] = ['cancelled', 'rejected', 'completed'];
const PER_PAGE_OPTIONS = [20, 50, 100];

export function CampaignListPage() {
  const canApprove = useAdminPermission('campaigns.approve');
  const { data: queuesData } = useDashboardQueues();
  const deleteCampaign = useDeleteCampaign();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [deleteTarget, setDeleteTarget] = useState<Campaign | null>(null);

  const { data, isLoading } = useCampaignsList({
    status: statusFilter === 'all' ? undefined : statusFilter,
    sort: 'created_at',
    direction: sortDirection,
    page,
    per_page: perPage,
  });

  const campaigns = useMemo(() => data?.data ?? [], [data]);
  const totalPages = data?.meta?.last_page ?? 1;
  const totalItems = data?.meta?.total ?? campaigns.length;

  const visibleCampaigns = useMemo(() => {
    if (!search.trim()) return campaigns;
    const q = search.toLowerCase();
    return campaigns.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.campaign_type?.display_name?.toLowerCase().includes(q) ||
        c.campaign_type?.platform?.name?.toLowerCase().includes(q)
    );
  }, [campaigns, search]);

  const visibleTotalBudget = useMemo(
    () => visibleCampaigns.reduce((acc, c) => acc + (c.budget_cents || 0), 0),
    [visibleCampaigns]
  );

  const pendingCount =
    queuesData?.pending_campaigns?.count ?? campaigns.filter((c) => c.status === 'pending_review').length;
  const syncFailedCount =
    queuesData?.sync_failed_campaigns?.count ?? campaigns.filter((c) => c.status === 'sync_failed').length;

  const getStatusBadgeVariant = (status: CampaignStatus) => {
    switch (status) {
      case 'approved':
      case 'active':
        return 'success';
      case 'pending_review':
      case 'syncing':
        return 'warning';
      case 'sync_failed':
      case 'rejected':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  const getStatusDotColor = (status: CampaignStatus) => {
    switch (status) {
      case 'approved':
      case 'active':
        return 'bg-emerald-500';
      case 'pending_review':
      case 'syncing':
        return 'bg-amber-500 animate-pulse';
      case 'sync_failed':
      case 'rejected':
        return 'bg-rose-500';
      default:
        return 'bg-slate-400';
    }
  };

  const filterTabs = [
    { key: 'all', label: 'All', count: totalItems },
    { key: 'pending_review', label: 'Pending Review', count: pendingCount, highlight: true },
    { key: 'active', label: 'Active' },
    { key: 'approved', label: 'Approved' },
    { key: 'syncing', label: 'Syncing' },
    { key: 'sync_failed', label: 'Sync Failed', count: syncFailedCount, alert: true },
    { key: 'paused', label: 'Paused' },
    { key: 'rejected', label: 'Rejected' },
  ];

  const isDeleteTargetTerminal = deleteTarget ? TERMINAL_STATUSES.includes(deleteTarget.status) : true;

  return (
    <div className="space-y-6">
      {/* ── Page Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
            <Megaphone className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Campaign Queue</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Review, approve, or reject advertiser campaigns and creative assets.
            </p>
          </div>
        </div>

        <Link to="/admin/campaigns/sync-failed">
          <Button
            variant="outline"
            size="sm"
            className="gap-2 border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/8 h-9"
          >
            <ShieldAlert className="h-4 w-4" />
            Sync-Failed Queue
            {syncFailedCount > 0 && (
              <span className="ml-0.5 px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-rose-500 text-white">
                {syncFailedCount}
              </span>
            )}
          </Button>
        </Link>
      </div>

      {/* ── Summary Stat Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Campaigns */}
        <div className="rounded-2xl bg-card border border-border shadow-card p-5 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Total Campaigns</p>
            <p className="text-2xl font-extrabold text-foreground mt-1">{totalItems}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">In system</p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <Layers className="h-5 w-5" />
          </span>
        </div>

        {/* Pending Review */}
        <div className="rounded-2xl bg-card border border-amber-500/25 shadow-card p-5 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Pending Review
            </p>
            <div className="flex items-center gap-2 mt-1">
              <p className="text-2xl font-extrabold text-amber-700 dark:text-amber-400">{pendingCount}</p>
              {pendingCount > 0 && (
                <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping shrink-0" />
              )}
            </div>
            <p className="text-[11px] text-amber-600/80 dark:text-amber-400/80 mt-0.5">Requires action</p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <Clock className="h-5 w-5" />
          </span>
        </div>

        {/* Page Budget */}
        <div className="rounded-2xl bg-card border border-border shadow-card p-5 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Page Budget</p>
            <p className="text-2xl font-extrabold text-foreground font-mono mt-1">
              {formatNaira(visibleTotalBudget)}
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">{visibleCampaigns.length} campaigns</p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
            <DollarSign className="h-5 w-5" />
          </span>
        </div>

        {/* Sync Failures */}
        <div className="rounded-2xl bg-card border border-rose-500/25 shadow-card p-5 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
              Sync Failures
            </p>
            <p className="text-2xl font-extrabold text-rose-700 dark:text-rose-400 mt-1">{syncFailedCount}</p>
            <Link
              to="/admin/campaigns/sync-failed"
              className="text-[11px] font-semibold text-rose-600 hover:underline inline-flex items-center gap-0.5 mt-0.5"
            >
              View queue <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
            <ShieldAlert className="h-5 w-5" />
          </span>
        </div>
      </div>

      {/* ── Filter & Controls Panel ── */}
      <div className="rounded-2xl bg-card border border-border shadow-card overflow-hidden">
        {/* Status filter tabs */}
        <div className="flex items-center gap-1 overflow-x-auto px-4 pt-4 pb-3 border-b border-border">
          <span className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground mr-2 shrink-0">
            <Filter className="h-3.5 w-3.5" /> Status:
          </span>
          {filterTabs.map((tab) => {
            const isActive = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => { setStatusFilter(tab.key); setPage(1); }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all shrink-0 ${
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-sm font-semibold'
                    : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                {tab.label}
                {typeof tab.count === 'number' && (
                  <span
                    className={`px-1.5 rounded-full text-[10px] font-bold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : tab.alert && tab.count > 0
                        ? 'bg-rose-500 text-white'
                        : tab.highlight && tab.count > 0
                        ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                        : 'bg-muted-foreground/15 text-muted-foreground'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Search + sort + per-page row */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search campaigns, platforms…"
              className="w-full h-9 rounded-xl border border-border bg-background pl-9 pr-8 text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground w-full sm:w-auto justify-between sm:justify-end">
            <span className="hidden md:inline">
              Showing <strong className="text-foreground">{visibleCampaigns.length}</strong> of{' '}
              <strong className="text-foreground">{totalItems}</strong>
            </span>
            <select
              value={perPage}
              onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }}
              className="h-9 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
            >
              {PER_PAGE_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n} / page
                </option>
              ))}
            </select>
            <button
              onClick={() => setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')}
              className="flex items-center gap-1.5 font-semibold text-foreground hover:text-primary transition-colors px-3 py-1.5 rounded-xl border border-border bg-background"
            >
              <ArrowUpDown className="h-3.5 w-3.5 text-primary" />
              {sortDirection === 'asc' ? 'Oldest First' : 'Newest First'}
            </button>
          </div>
        </div>
      </div>

      {/* ── Campaigns Grid ── */}
      {isLoading ? (
        <div className="rounded-2xl bg-card border border-border shadow-card py-16 flex flex-col items-center gap-2 text-muted-foreground">
          <div className="h-5 w-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-xs">Loading campaigns…</span>
        </div>
      ) : visibleCampaigns.length === 0 ? (
        <div className="rounded-2xl bg-card border border-border shadow-card py-16 flex flex-col items-center gap-2">
          <Layers className="h-8 w-8 text-muted-foreground/40" />
          <span className="font-semibold text-foreground text-sm">No campaigns found</span>
          <span className="text-xs text-muted-foreground">Try adjusting your filters or search query.</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleCampaigns.map((c) => {
            const target = c.target_units || 1;
            const completed = c.completed_units || 0;
            const pct = Math.min(100, Math.round((completed / target) * 100));

            return (
              <div
                key={c.id}
                className="rounded-2xl bg-card border border-border shadow-card p-4 flex flex-col gap-3 hover:shadow-md hover:border-primary/30 transition-all"
              >
                {/* Top row: platform/type + delete */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-semibold text-xs text-foreground block truncate">
                      {c.campaign_type?.platform?.icon ? `${c.campaign_type.platform.icon} ` : ''}
                      {c.campaign_type?.display_name || 'Standard'}
                    </span>
                    <span className="text-[10px] font-semibold text-primary/80 uppercase tracking-wider">
                      {c.campaign_type?.platform?.name || 'Multi-platform'}
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-muted-foreground hover:text-rose-600 hover:bg-rose-500/10 shrink-0"
                    onClick={() => setDeleteTarget(c)}
                    aria-label="Delete campaign"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>

                {/* Name + id */}
                <div>
                  <Link
                    to={`/admin/campaigns/${c.id}`}
                    state={{ campaign: c }}
                    className="font-semibold text-sm text-foreground hover:text-primary transition-colors block truncate"
                  >
                    {c.name}
                  </Link>
                  <span className="text-[10px] font-mono text-muted-foreground truncate block">
                    {c.id.slice(0, 24)}…
                  </span>
                </div>

                {/* Budget */}
                <p className="font-mono text-lg font-bold text-foreground">{formatNaira(c.budget_cents)}</p>

                {/* Progress */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                    <span>{completed.toLocaleString()} / {target.toLocaleString()}</span>
                    <span className="font-bold text-foreground">{pct}%</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        pct >= 100 ? 'bg-emerald-500' : pct > 50 ? 'bg-primary' : 'bg-amber-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Footer: status + date + action */}
                <div className="flex items-center justify-between pt-3 mt-auto border-t border-border/60">
                  <div className="flex items-center gap-1.5">
                    <span className={`h-2 w-2 rounded-full shrink-0 ${getStatusDotColor(c.status)}`} />
                    <Badge variant={getStatusBadgeVariant(c.status)} className="capitalize text-[11px]">
                      {c.status.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-muted-foreground whitespace-nowrap">{formatDate(c.created_at)}</span>
                    <Link to={`/admin/campaigns/${c.id}`} state={{ campaign: c }}>
                      {canApprove && c.status === 'pending_review' ? (
                        <Button size="sm" className="h-7 text-xs gap-1 bg-amber-500 hover:bg-amber-600 text-white font-semibold">
                          <Zap className="h-3.5 w-3.5" /> Review
                        </Button>
                      ) : (
                        <Button variant="ghost" size="sm" className="h-7 text-xs gap-0.5 text-muted-foreground hover:text-foreground">
                          <Eye className="h-3.5 w-3.5" /> View
                          <ChevronRight className="h-3 w-3" />
                        </Button>
                      )}
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      <div className="rounded-2xl bg-card border border-border shadow-card">
        <OffsetPagination page={page} totalPages={totalPages} totalItems={totalItems} perPage={perPage} onPageChange={setPage} />
      </div>

      {/* Delete confirmation */}
      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteCampaign.mutate(deleteTarget.id)}
        title="Delete campaign?"
        description={
          deleteTarget
            ? isDeleteTargetTerminal
              ? `This will permanently remove "${deleteTarget.name}" from the campaign queue. This can't be undone from the admin console.`
              : `This will cancel "${deleteTarget.name}", refund its unspent budget to the advertiser's wallet, and remove it from the queue. This can't be undone from the admin console.`
            : ''
        }
        confirmText="Delete Campaign"
        variant="danger"
        isLoading={deleteCampaign.isPending}
      />
    </div>
  );
}
