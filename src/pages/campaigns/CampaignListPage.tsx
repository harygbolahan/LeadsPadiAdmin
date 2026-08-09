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
} from 'lucide-react';
import { useCampaignsList } from '@/hooks/api/useCampaigns';
import { useDashboardQueues } from '@/hooks/api/useDashboard';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { OffsetPagination } from '@/components/ui/Pagination';
import { formatNaira, formatDate } from '@/lib/formatters';
import type { CampaignStatus } from '@/types/admin';

export function CampaignListPage() {
  const canApprove = useAdminPermission('campaigns.approve');
  const { data: queuesData } = useDashboardQueues();

  // Filters & Sorting state
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc'); // Default oldest first

  // Pagination
  const [page, setPage] = useState(1);
  const perPage = 10;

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

  // Modern Search Filter across current page results
  const visibleCampaigns = useMemo(() => {
    if (!search.trim()) return campaigns;
    const q = search.toLowerCase();
    return campaigns.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.campaign_type?.display_name?.toLowerCase().includes(q) ||
        c.campaign_type?.platform?.toLowerCase().includes(q)
    );
  }, [campaigns, search]);

  // Aggregate budget on visible items for summary
  const visibleTotalBudget = useMemo(() => {
    return visibleCampaigns.reduce((acc, c) => acc + (c.budget_cents || 0), 0);
  }, [visibleCampaigns]);

  const pendingCount = queuesData?.pending_campaigns?.count ?? campaigns.filter(c => c.status === 'pending_review').length;
  const syncFailedCount = queuesData?.sync_failed_campaigns?.count ?? campaigns.filter(c => c.status === 'sync_failed').length;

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
      case 'cancelled':
      case 'paused':
      case 'completed':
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
        return 'bg-slate-400 dark:bg-slate-500';
    }
  };

  // Status Filter Quick Tabs Definitions
  const filterTabs = [
    { key: 'all', label: 'All Campaigns', count: totalItems },
    { key: 'pending_review', label: 'Pending Review', count: pendingCount, highlight: true },
    { key: 'active', label: 'Active' },
    { key: 'approved', label: 'Approved' },
    { key: 'syncing', label: 'Syncing' },
    { key: 'sync_failed', label: 'Sync Failed', count: syncFailedCount, alert: true },
    { key: 'paused', label: 'Paused' },
    { key: 'rejected', label: 'Rejected' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Megaphone className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Campaign Moderation Queue
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                Review, audit, approve, or reject advertiser campaigns and creative assets.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link to="/admin/campaigns/sync-failed">
            <Button
              variant="outline"
              size="sm"
              className="gap-2 border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors shadow-2xs"
            >
              <ShieldAlert className="h-4 w-4" />
              <span>Sync-Failed Queue</span>
              {syncFailedCount > 0 && (
                <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-rose-500 text-white">
                  {syncFailedCount}
                </span>
              )}
            </Button>
          </Link>
        </div>
      </div>

      {/* Operational Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Campaigns */}
        <div className="rounded-2xl border bg-card p-4 shadow-2xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Total Campaigns</span>
            <div className="text-2xl font-bold text-foreground font-mono">{totalItems}</div>
            <p className="text-[11px] text-muted-foreground">In system database</p>
          </div>
          <div className="p-3 rounded-xl bg-muted text-muted-foreground">
            <Layers className="h-5 w-5" />
          </div>
        </div>

        {/* Pending Moderation */}
        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4 shadow-2xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400 uppercase tracking-wider">Pending Review</span>
            <div className="text-2xl font-bold text-amber-700 dark:text-amber-400 font-mono flex items-center gap-1.5">
              {pendingCount}
              {pendingCount > 0 && <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping" />}
            </div>
            <p className="text-[11px] text-amber-700/80 dark:text-amber-400/80">Requires admin action</p>
          </div>
          <div className="p-3 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-400">
            <Clock className="h-5 w-5" />
          </div>
        </div>

        {/* Queued Budget */}
        <div className="rounded-2xl border bg-card p-4 shadow-2xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Page Total Budget</span>
            <div className="text-2xl font-bold text-foreground font-mono">{formatNaira(visibleTotalBudget)}</div>
            <p className="text-[11px] text-muted-foreground">Across {visibleCampaigns.length} campaigns</p>
          </div>
          <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <DollarSign className="h-5 w-5" />
          </div>
        </div>

        {/* Sync Status Warning */}
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-4 shadow-2xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-medium text-rose-700 dark:text-rose-400 uppercase tracking-wider">Sync Failures</span>
            <div className="text-2xl font-bold text-rose-700 dark:text-rose-400 font-mono">{syncFailedCount}</div>
            <Link to="/admin/campaigns/sync-failed" className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1">
              View Sync Queue <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="p-3 rounded-xl bg-rose-500/20 text-rose-600 dark:text-rose-400">
            <ShieldAlert className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Filter & Controls Panel */}
      <div className="rounded-2xl border bg-card p-4 shadow-2xs space-y-4">
        {/* Status Filter Quick Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none border-b pb-3">
          <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1 mr-2 shrink-0">
            <Filter className="h-3.5 w-3.5" /> Filter:
          </span>
          {filterTabs.map((tab) => {
            const isActive = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => {
                  setStatusFilter(tab.key);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all shrink-0 flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-2xs font-semibold'
                    : 'bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground'
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                      isActive
                        ? 'bg-primary-foreground/20 text-primary-foreground'
                        : tab.alert && tab.count > 0
                        ? 'bg-rose-500 text-white font-bold'
                        : tab.highlight && tab.count > 0
                        ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 font-bold'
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

        {/* Search Bar and Sorting Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search campaigns or platforms..."
              className="w-full rounded-xl border bg-background pl-9 pr-8 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary shadow-2xs"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground p-0.5 rounded-full"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between w-full sm:w-auto gap-3 text-xs text-muted-foreground">
            <span>
              Showing <strong className="text-foreground">{visibleCampaigns.length}</strong> of{' '}
              <strong className="text-foreground">{totalItems}</strong>
            </span>

            <button
              onClick={() => setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')}
              className="flex items-center gap-1.5 font-semibold text-foreground hover:text-primary transition-colors px-3 py-1.5 rounded-lg border bg-background shadow-2xs"
            >
              <ArrowUpDown className="h-3.5 w-3.5 text-primary" />
              <span>Created: {sortDirection === 'asc' ? 'Oldest First' : 'Newest First'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Campaigns Table */}
      <div className="rounded-2xl border bg-card shadow-2xs overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead className="font-semibold text-xs text-foreground">Campaign Title</TableHead>
              <TableHead className="font-semibold text-xs text-foreground">Platform & Type</TableHead>
              <TableHead className="font-semibold text-xs text-foreground">Budget</TableHead>
              <TableHead className="font-semibold text-xs text-foreground">Units Progress</TableHead>
              <TableHead className="font-semibold text-xs text-foreground">Status</TableHead>
              <TableHead className="font-semibold text-xs text-foreground">Created Date</TableHead>
              <TableHead className="font-semibold text-xs text-foreground text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-muted-foreground text-xs">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <div className="h-5 w-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    <span>Fetching moderation queue campaigns...</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : visibleCampaigns.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Layers className="h-8 w-8 text-muted-foreground/50" />
                    <span className="font-semibold text-foreground text-sm">No campaigns found</span>
                    <span className="text-xs">No campaign records matched the active filter or search query.</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              visibleCampaigns.map((c) => {
                const target = c.target_units || 1;
                const completed = c.completed_units || 0;
                const pct = Math.min(100, Math.round((completed / target) * 100));

                return (
                  <TableRow key={c.id} className="hover:bg-muted/30 transition-colors">
                    {/* Title */}
                    <TableCell className="font-medium text-foreground max-w-[240px]">
                      <Link
                        to={`/admin/campaigns/${c.id}`}
                        state={{ campaign: c }}
                        className="hover:text-primary transition-colors block font-semibold truncate text-xs"
                      >
                        {c.name}
                      </Link>
                      <span className="text-[10px] font-mono text-muted-foreground truncate block">
                        ID: {c.id.slice(0, 18)}...
                      </span>
                    </TableCell>

                    {/* Type & Platform */}
                    <TableCell className="text-xs">
                      <div className="flex flex-col">
                        <span className="font-semibold text-foreground">
                          {c.campaign_type?.display_name || 'Standard Campaign'}
                        </span>
                        <span className="text-[10px] font-medium text-primary/80 uppercase tracking-wider">
                          {c.campaign_type?.platform || 'Multi-platform'}
                        </span>
                      </div>
                    </TableCell>

                    {/* Budget */}
                    <TableCell className="font-mono text-xs font-bold text-foreground">
                      {formatNaira(c.budget_cents)}
                    </TableCell>

                    {/* Progress Bar */}
                    <TableCell className="text-xs max-w-[160px]">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-mono">
                          <span className="text-muted-foreground">
                            {completed.toLocaleString()} / {target.toLocaleString()}
                          </span>
                          <span className="font-semibold text-foreground">{pct}%</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              pct >= 100
                                ? 'bg-emerald-500'
                                : pct > 50
                                ? 'bg-primary'
                                : 'bg-amber-500'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </TableCell>

                    {/* Status Badge */}
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <span className={`h-2 w-2 rounded-full ${getStatusDotColor(c.status)}`} />
                        <Badge variant={getStatusBadgeVariant(c.status)} className="capitalize text-[11px] py-0.5">
                          {c.status.replace('_', ' ')}
                        </Badge>
                      </div>
                    </TableCell>

                    {/* Created Date */}
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatDate(c.created_at)}
                    </TableCell>

                    {/* Action */}
                    <TableCell className="text-right">
                      <Link to={`/admin/campaigns/${c.id}`} state={{ campaign: c }}>
                        {canApprove && c.status === 'pending_review' ? (
                          <Button
                            size="sm"
                            className="h-8 text-xs gap-1.5 bg-amber-600 hover:bg-amber-700 text-white font-medium shadow-2xs"
                          >
                            <Zap className="h-3.5 w-3.5" />
                            Review
                          </Button>
                        ) : (
                          <Button variant="ghost" size="sm" className="h-8 text-xs gap-1.5 text-muted-foreground hover:text-foreground">
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Button>
                        )}
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Footer */}
      <OffsetPagination page={page} totalPages={totalPages} totalItems={totalItems} perPage={perPage} onPageChange={setPage} />
    </div>
  );
}
