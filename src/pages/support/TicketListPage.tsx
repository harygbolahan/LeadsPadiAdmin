import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LifeBuoy, Eye } from 'lucide-react';
import { useAdminStore } from '@/stores/useAdminStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { formatDateTime } from '@/lib/formatters';

export function TicketListPage() {
  const supportTickets = useAdminStore((s) => s.supportTickets);
  const currentAdmin = useAdminStore((s) => s.currentAdmin);

  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [assignedFilter, setAssignedFilter] = useState('all');
  const [search, setSearch] = useState('');

  const filteredTickets = supportTickets.filter((t) => {
    const matchesSearch =
      t.subject.toLowerCase().includes(search.toLowerCase()) ||
      t.organization_name.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    const matchesPriority = priorityFilter === 'all' || t.priority === priorityFilter;
    const matchesAssigned =
      assignedFilter === 'all' ||
      (assignedFilter === 'me' && t.assigned_admin_id === currentAdmin?.id) ||
      (assignedFilter === 'unassigned' && !t.assigned_admin_id);
    return matchesSearch && matchesStatus && matchesPriority && matchesAssigned;
  });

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
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 rounded-xl border bg-card p-4 shadow-xs">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search ticket subject or org..."
          className="w-full rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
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
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="all">All Priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>

        <select
          value={assignedFilter}
          onChange={(e) => setAssignedFilter(e.target.value)}
          className="rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="all">All Admin Assignments</option>
          <option value="me">Assigned to Me</option>
          <option value="unassigned">Unassigned</option>
        </select>
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Ticket ID & Subject</TableHead>
            <TableHead>Organization</TableHead>
            <TableHead>Priority</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Assigned Admin</TableHead>
            <TableHead>Last Updated</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredTickets.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-8 text-muted-foreground text-xs">
                No support tickets match the selected filters.
              </TableCell>
            </TableRow>
          ) : (
            filteredTickets.map((t) => (
              <TableRow key={t.id}>
                <TableCell className="font-semibold text-foreground">
                  <Link to={`/admin/support-tickets/${t.id}`} className="hover:text-primary transition-colors">
                    {t.subject}
                  </Link>
                  <code className="text-[11px] font-mono text-muted-foreground block">{t.id}</code>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{t.organization_name}</TableCell>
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
                  {t.assigned_admin_name ? (
                    <span className="font-medium text-foreground">{t.assigned_admin_name}</span>
                  ) : (
                    <span className="text-muted-foreground italic">Unassigned</span>
                  )}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{formatDateTime(t.updated_at)}</TableCell>
                <TableCell className="text-right">
                  <Link to={`/admin/support-tickets/${t.id}`}>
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
    </div>
  );
}
