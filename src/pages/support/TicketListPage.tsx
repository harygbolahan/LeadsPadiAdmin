import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { LifeBuoy, Eye, Search, User, X } from 'lucide-react';
import { useSupportTickets } from '@/hooks/api/useSupportTickets';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { OffsetPagination } from '@/components/ui/Pagination';
import { formatDateTime } from '@/lib/formatters';
import type { TicketPriority, TicketStatus } from '@/types/admin';

export function TicketListPage() {
  const [statusFilter, setStatusFilter] = useState<TicketStatus | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<TicketPriority | 'all'>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 20;

  const { data, isLoading } = useSupportTickets({
    status: statusFilter === 'all' ? undefined : statusFilter,
    priority: priorityFilter === 'all' ? undefined : priorityFilter,
    page,
    per_page: perPage,
  });

  const tickets = useMemo(() => data?.data ?? [], [data]);
  const totalPages = data?.meta?.last_page ?? 1;
  const totalItems = data?.meta?.total ?? tickets.length;

  const visibleTickets = useMemo(() => {
    if (!search.trim()) return tickets;
    const q = search.toLowerCase();
    return tickets.filter(
      (t) =>
        t.subject.toLowerCase().includes(q) ||
        t.opened_by?.name?.toLowerCase().includes(q) ||
        t.assigned_to_admin?.name?.toLowerCase().includes(q)
    );
  }, [tickets, search]);

  // Priority badge helper
  const getPriorityBadgeVariant = (priority: TicketPriority) => {
    switch (priority) {
      case 'urgent':
        return 'destructive';
      case 'high':
        return 'warning';
      case 'normal':
        return 'primary';
      default:
        return 'outline';
    }
  };

  // Status badge helper
  const getStatusBadgeClass = (status: TicketStatus) => {
    switch (status) {
      case 'open':
        return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20';
      case 'pending':
        return 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20';
      case 'resolved':
        return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20';
      case 'closed':
        return 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/20';
      default:
        return '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card rounded-2xl border border-border p-6 shadow-xs">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary shrink-0 border border-primary/20">
            <LifeBuoy className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black tracking-tight text-foreground">Support Tickets</h1>
              <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-bold border border-primary/20">
                {totalItems} Total
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Review, assign, and respond to advertiser inquiry tickets and technical requests.
            </p>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-card rounded-2xl border border-border p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Search Box */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by subject or user..."
              className="w-full rounded-xl border border-input bg-background pl-10 pr-9 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/40 transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Status Filter Dropdown */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as TicketStatus | 'all');
              setPage(1);
            }}
            className="rounded-xl border border-input bg-background px-3.5 py-2 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-colors"
          >
            <option value="all">All Statuses</option>
            <option value="open">Open</option>
            <option value="pending">Pending</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>

          {/* Priority Filter Dropdown */}
          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value as TicketPriority | 'all');
              setPage(1);
            }}
            className="rounded-xl border border-input bg-background px-3.5 py-2 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-colors"
          >
            <option value="all">All Priorities</option>
            <option value="urgent font-bold text-rose-500">Urgent</option>
            <option value="high">High</option>
            <option value="normal">Normal</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-card rounded-2xl border border-border shadow-xs overflow-hidden space-y-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="font-bold text-[11px] uppercase tracking-wider">Subject &amp; Inquiry</TableHead>
                <TableHead className="font-bold text-[11px] uppercase tracking-wider">Opened By</TableHead>
                <TableHead className="font-bold text-[11px] uppercase tracking-wider text-center">Priority</TableHead>
                <TableHead className="font-bold text-[11px] uppercase tracking-wider text-center">Status</TableHead>
                <TableHead className="font-bold text-[11px] uppercase tracking-wider">Assigned Staff</TableHead>
                <TableHead className="font-bold text-[11px] uppercase tracking-wider">Last Updated</TableHead>
                <TableHead className="font-bold text-[11px] uppercase tracking-wider text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-xs font-semibold text-muted-foreground">
                    Loading support tickets directory...
                  </TableCell>
                </TableRow>
              ) : visibleTickets.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <LifeBuoy className="h-8 w-8 text-muted-foreground/50" />
                      <p className="text-xs font-bold text-foreground">No support tickets match the selected filters.</p>
                      <p className="text-[11px] text-muted-foreground">Adjust status or priority filters to view more items.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                visibleTickets.map((t) => (
                  <TableRow key={t.id} className="hover:bg-muted/30 transition-colors">
                    <TableCell className="max-w-[260px]">
                      <Link
                        to={`/admin/support-tickets/${t.id}`}
                        state={{ ticket: t }}
                        className="font-bold text-xs text-foreground hover:text-primary transition-colors block truncate"
                      >
                        {t.subject}
                      </Link>
                      <span className="text-[10px] text-muted-foreground font-mono">ID: {t.id}</span>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-primary/10 text-primary font-bold text-[10px] flex items-center justify-center shrink-0">
                          {t.opened_by?.name ? t.opened_by.name.charAt(0).toUpperCase() : <User className="w-3 h-3" />}
                        </div>
                        <span className="text-xs font-semibold text-foreground truncate max-w-[120px]">
                          {t.opened_by?.name ?? 'Advertiser'}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="text-center">
                      <Badge variant={getPriorityBadgeVariant(t.priority)} className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md">
                        {t.priority}
                      </Badge>
                    </TableCell>

                    <TableCell className="text-center">
                      <Badge className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md ${getStatusBadgeClass(t.status)}`}>
                        {t.status}
                      </Badge>
                    </TableCell>

                    <TableCell className="text-xs">
                      {t.assigned_to_admin ? (
                        <span className="font-bold text-foreground bg-muted px-2 py-0.5 rounded-md border border-border text-[11px]">
                          {t.assigned_to_admin.name}
                        </span>
                      ) : (
                        <span className="text-muted-foreground italic text-[11px]">Unassigned</span>
                      )}
                    </TableCell>

                    <TableCell className="text-xs font-medium text-muted-foreground">{formatDateTime(t.updated_at)}</TableCell>

                    <TableCell className="text-right">
                      <Link to={`/admin/support-tickets/${t.id}`} state={{ ticket: t }}>
                        <Button variant="ghost" size="sm" className="h-8 gap-1.5 font-bold text-xs hover:bg-primary/10 hover:text-primary">
                          <Eye className="h-3.5 w-3.5" />
                          View Thread
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <div className="p-4 border-t border-border">
          <OffsetPagination page={page} totalPages={totalPages} totalItems={totalItems} perPage={perPage} onPageChange={setPage} />
        </div>
      </div>
    </div>
  );
}

