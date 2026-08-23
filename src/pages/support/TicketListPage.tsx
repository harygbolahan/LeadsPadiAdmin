import { useMemo, useState, type ComponentType } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { LifeBuoy, Eye, Search, User, X, Bot, Clock3, UserCheck } from 'lucide-react';
import { useSupportTickets } from '@/hooks/api/useSupportTickets';
import { useAdminSupportRealtime } from '@/hooks/useAdminSupportRealtime';
import { useAuthStore } from '@/stores/authStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { OffsetPagination } from '@/components/ui/Pagination';
import { formatDateTime } from '@/lib/formatters';
import type { TicketMode, TicketPriority, TicketStatus } from '@/types/admin';

type ModeTab = 'all' | 'awaiting_human' | 'bot' | 'mine' | 'resolved';

const MODE_TABS: { key: ModeTab; label: string; icon: ComponentType<{ className?: string }> }[] = [
  { key: 'all', label: 'All Tickets', icon: LifeBuoy },
  { key: 'awaiting_human', label: 'Needs Human', icon: Clock3 },
  { key: 'mine', label: 'Claimed by Me', icon: UserCheck },
  { key: 'bot', label: 'Bot Handling', icon: Bot },
  { key: 'resolved', label: 'Resolved', icon: Eye },
];

export function TicketListPage() {
  const [modeTab, setModeTab] = useState<ModeTab>('all');
  const [statusFilter, setStatusFilter] = useState<TicketStatus | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<TicketPriority | 'all'>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 20;

  const admin = useAuthStore((state) => state.admin);
  const queryClient = useQueryClient();

  // Mode tabs and the status dropdown both drive `status`/`mode` query params —
  // "Resolved" forces status=resolved; the other mode tabs set `mode` directly.
  // "Claimed by Me" additionally needs a client-side pass, since the backend's
  // `assigned_to_admin_user_id` filter takes the admin's internal integer id,
  // which the auth store doesn't expose (it only carries the admin's uuid).
  const modeParam: TicketMode[] | undefined =
    modeTab === 'awaiting_human' ? ['awaiting_human'] : modeTab === 'bot' ? ['bot'] : modeTab === 'mine' ? ['human'] : undefined;
  const effectiveStatus = modeTab === 'resolved' ? 'resolved' : statusFilter === 'all' ? undefined : statusFilter;

  const { data, isLoading } = useSupportTickets({
    status: effectiveStatus,
    priority: priorityFilter === 'all' ? undefined : priorityFilter,
    mode: modeParam,
    page,
    per_page: perPage,
  });

  useAdminSupportRealtime(() => {
    queryClient.invalidateQueries({ queryKey: ['admin-support-tickets'] });
  });

  const tickets = useMemo(() => data?.data ?? [], [data]);
  const totalPages = data?.meta?.last_page ?? 1;
  const totalItems = data?.meta?.total ?? tickets.length;

  const visibleTickets = useMemo(() => {
    let list = tickets;
    if (modeTab === 'mine' && admin) {
      list = list.filter((t) => t.assigned_to_admin?.email === admin.email);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (t) =>
          t.subject.toLowerCase().includes(q) ||
          t.opened_by?.name?.toLowerCase().includes(q) ||
          t.assigned_to_admin?.name?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [tickets, search, modeTab, admin]);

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

  const getModeBadge = (mode: TicketMode) => {
    switch (mode) {
      case 'bot':
        return { label: 'Bot Handling', className: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/20' };
      case 'awaiting_human':
        return { label: 'Needs Human', className: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20' };
      case 'human':
        return { label: 'Human', className: 'bg-primary/10 text-primary border border-primary/20' };
      default:
        return { label: mode, className: '' };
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

      {/* Mode Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {MODE_TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setModeTab(key);
              setPage(1);
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
              modeTab === key
                ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                : 'bg-card text-muted-foreground border-border hover:text-foreground hover:border-primary/40'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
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
                <TableHead className="font-bold text-[11px] uppercase tracking-wider text-center">Mode</TableHead>
                <TableHead className="font-bold text-[11px] uppercase tracking-wider">Assigned Staff</TableHead>
                <TableHead className="font-bold text-[11px] uppercase tracking-wider">Last Updated</TableHead>
                <TableHead className="font-bold text-[11px] uppercase tracking-wider text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-xs font-semibold text-muted-foreground">
                    Loading support tickets directory...
                  </TableCell>
                </TableRow>
              ) : visibleTickets.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <LifeBuoy className="h-8 w-8 text-muted-foreground/50" />
                      <p className="text-xs font-bold text-foreground">No support tickets match the selected filters.</p>
                      <p className="text-[11px] text-muted-foreground">Adjust status, priority, or mode filters to view more items.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                visibleTickets.map((t) => {
                  const modeBadge = getModeBadge(t.mode);
                  return (
                    <TableRow key={t.id} className="hover:bg-muted/30 transition-colors">
                      <TableCell className="max-w-[260px]">
                        <div className="flex items-center gap-1.5">
                          <Link
                            to={`/admin/support-tickets/${t.id}`}
                            state={{ ticket: t }}
                            className="font-bold text-xs text-foreground hover:text-primary transition-colors block truncate"
                          >
                            {t.subject}
                          </Link>
                          {t.unread_count > 0 && (
                            <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold shrink-0">
                              {t.unread_count}
                            </span>
                          )}
                        </div>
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

                      <TableCell className="text-center">
                        <Badge className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md ${modeBadge.className}`}>
                          {modeBadge.label}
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
                  );
                })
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
