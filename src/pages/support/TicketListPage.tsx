import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { LifeBuoy, Eye } from 'lucide-react';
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

  // No server-side text search on this endpoint — filters only the current page.
  const visibleTickets = useMemo(() => {
    if (!search.trim()) return tickets;
    const q = search.toLowerCase();
    return tickets.filter((t) => t.subject.toLowerCase().includes(q));
  }, [tickets, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <LifeBuoy className="h-6 w-6 text-primary" />
            Support Tickets Directory
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage inquiry tickets submitted by corporate advertiser organizations.
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border bg-card p-4 shadow-xs">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter current page by subject..."
          className="w-full rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
        />

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as TicketStatus | 'all');
            setPage(1);
          }}
          className="rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="all">All Ticket Statuses</option>
          <option value="open">Open</option>
          <option value="pending">Pending</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => {
            setPriorityFilter(e.target.value as TicketPriority | 'all');
            setPage(1);
          }}
          className="rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="all">All Priorities</option>
          <option value="low">Low</option>
          <option value="normal">Normal</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Subject</TableHead>
            <TableHead>Opened By</TableHead>
            <TableHead>Priority</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Assigned Admin</TableHead>
            <TableHead>Last Updated</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-8 text-muted-foreground text-xs">
                Loading support tickets...
              </TableCell>
            </TableRow>
          ) : visibleTickets.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-8 text-muted-foreground text-xs">
                No support tickets match the selected filters.
              </TableCell>
            </TableRow>
          ) : (
            visibleTickets.map((t) => (
              <TableRow key={t.id}>
                <TableCell className="font-semibold text-foreground">
                  <Link to={`/admin/support-tickets/${t.id}`} state={{ ticket: t }} className="hover:text-primary transition-colors">
                    {t.subject}
                  </Link>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{t.opened_by?.name}</TableCell>
                <TableCell>
                  <Badge variant={t.priority === 'urgent' ? 'destructive' : t.priority === 'high' ? 'warning' : 'outline'}>
                    {t.priority}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={t.status === 'open' ? 'success' : t.status === 'resolved' ? 'primary' : 'outline'}>
                    {t.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs">
                  {t.assigned_to_admin ? (
                    <span className="font-medium text-foreground">{t.assigned_to_admin.name}</span>
                  ) : (
                    <span className="text-muted-foreground italic">Unassigned</span>
                  )}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{formatDateTime(t.updated_at)}</TableCell>
                <TableCell className="text-right">
                  <Link to={`/admin/support-tickets/${t.id}`} state={{ ticket: t }}>
                    <Button variant="ghost" size="sm" className="h-8 gap-1">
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

      <OffsetPagination page={page} totalPages={totalPages} totalItems={totalItems} perPage={perPage} onPageChange={setPage} />
    </div>
  );
}
