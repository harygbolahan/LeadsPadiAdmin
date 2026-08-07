import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Megaphone, Search, ArrowUpDown, Eye, ShieldAlert } from 'lucide-react';
import { useAdminStore } from '@/stores/useAdminStore';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { OffsetPagination } from '@/components/ui/Pagination';
import { formatNaira, formatDate } from '@/lib/formatters';
import type { CampaignStatus } from '@/types/admin';

export function CampaignListPage() {
  const campaigns = useAdminStore((s) => s.campaigns);
  const campaignTypes = useAdminStore((s) => s.campaignTypes);
  const organizations = useAdminStore((s) => s.organizations);
  const canApprove = useAdminPermission('campaigns.approve');

  // Filters & Sorting state
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [orgFilter, setOrgFilter] = useState<string>('all');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc'); // Default oldest first

  // Pagination
  const [page, setPage] = useState(1);
  const perPage = 10;

  const filteredCampaigns = useMemo(() => {
    return campaigns
      .filter((c) => {
        const matchesSearch =
          c.title.toLowerCase().includes(search.toLowerCase()) ||
          c.organization_name.toLowerCase().includes(search.toLowerCase());
        const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
        const matchesType = typeFilter === 'all' || c.type_slug === typeFilter;
        const matchesOrg = orgFilter === 'all' || c.organization_id.toString() === orgFilter;
        return matchesSearch && matchesStatus && matchesType && matchesOrg;
      })
      .sort((a, b) => {
        const tA = new Date(a.created_at).getTime();
        const tB = new Date(b.created_at).getTime();
        return sortDirection === 'asc' ? tA - tB : tB - tA;
      });
  }, [campaigns, search, statusFilter, typeFilter, orgFilter, sortDirection]);

  const totalPages = Math.ceil(filteredCampaigns.length / perPage) || 1;
  const paginatedCampaigns = filteredCampaigns.slice((page - 1) * perPage, page * perPage);

  const getStatusBadgeVariant = (status: CampaignStatus): BadgeVariant => {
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Megaphone className="h-6 w-6 text-primary" />
            Campaign Moderation Queue
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Review, approve, or reject advertiser campaigns and creative assets.
          </p>
        </div>
        <Link to="/admin/campaigns/sync-failed">
          <Button variant="outline" size="sm" className="gap-2 border-rose-500/30 text-rose-600 dark:text-rose-400">
            <ShieldAlert className="h-4 w-4" />
            Sync-Failed Queue
          </Button>
        </Link>
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 rounded-xl border bg-card p-4 shadow-xs">
        {/* Search */}
        <div className="relative md:col-span-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title or organization..."
            className="w-full rounded-lg border bg-background pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {/* Status Filter */}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="all">All Statuses</option>
          <option value="pending_review">Pending Review</option>
          <option value="approved">Approved</option>
          <option value="active">Active</option>
          <option value="sync_failed">Sync Failed</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
          <option value="completed">Completed</option>
        </select>

        {/* Campaign Type Filter */}
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="all">All Campaign Types</option>
          {campaignTypes.map((t) => (
            <option key={t.slug} value={t.slug}>
              {t.display_name}
            </option>
          ))}
        </select>

        {/* Organization Filter */}
        <select
          value={orgFilter}
          onChange={(e) => setOrgFilter(e.target.value)}
          className="rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="all">All Organizations</option>
          {organizations.map((o) => (
            <option key={o.id} value={o.id.toString()}>
              {o.name}
            </option>
          ))}
        </select>
      </div>

      {/* Sort Bar */}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Showing {filteredCampaigns.length} campaigns</span>
        <button
          onClick={() => setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')}
          className="flex items-center gap-1 font-semibold text-foreground hover:text-primary transition-colors"
        >
          <ArrowUpDown className="h-3.5 w-3.5" />
          Sorted by Created Date: {sortDirection === 'asc' ? 'Oldest First (Default)' : 'Newest First'}
        </button>
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Campaign Title</TableHead>
            <TableHead>Organization</TableHead>
            <TableHead>Type & Platform</TableHead>
            <TableHead>Budget (₦)</TableHead>
            <TableHead>Units Progress</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Created At</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {paginatedCampaigns.length === 0 ? (
            <TableRow>
              <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                No campaigns match the selected filters.
              </TableCell>
            </TableRow>
          ) : (
            paginatedCampaigns.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="font-semibold text-foreground max-w-[220px] truncate">
                  <Link to={`/admin/campaigns/${c.id}`} className="hover:text-primary transition-colors">
                    {c.title}
                  </Link>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{c.organization_name}</TableCell>
                <TableCell className="text-xs">
                  <span className="font-medium text-foreground">{c.type_display_name}</span>
                  <span className="text-muted-foreground block text-[11px]">{c.platform}</span>
                </TableCell>
                <TableCell className="font-mono text-xs font-semibold">
                  {formatNaira(c.total_budget_cents)}
                </TableCell>
                <TableCell className="text-xs">
                  {c.completed_units.toLocaleString()} / {c.total_units.toLocaleString()}
                </TableCell>
                <TableCell>
                  <Badge variant={getStatusBadgeVariant(c.status)}>
                    {c.status.replace('_', ' ')}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{formatDate(c.created_at)}</TableCell>
                <TableCell className="text-right">
                  <Link to={`/admin/campaigns/${c.id}`}>
                    <Button variant="ghost" size="sm" className="h-8 gap-1">
                      <Eye className="h-3.5 w-3.5" />
                      {canApprove && c.status === 'pending_review' ? 'Review' : 'View'}
                    </Button>
                  </Link>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <OffsetPagination
        page={page}
        totalPages={totalPages}
        totalItems={filteredCampaigns.length}
        perPage={perPage}
        onPageChange={setPage}
      />
    </div>
  );
}
