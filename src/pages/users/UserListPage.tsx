import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Users as UsersIcon, Search, Eye, UserCheck, UserX, FileText, Wallet } from 'lucide-react';
import { useUsers } from '@/hooks/api/useUsers';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { OffsetPagination } from '@/components/ui/Pagination';
import { formatNaira } from '@/lib/formatters';

export function UserListPage() {
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage] = useState(1);
  const [billingFilter, setBillingFilter] = useState<'all' | 'wallet' | 'invoice'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const perPage = 10;

  // Backend rejects a 1-character `query` with SEARCH_QUERY_TOO_SHORT — only send it once it's 0 or 2+ chars.
  const trimmed = searchInput.trim();
  const query = trimmed.length === 0 || trimmed.length >= 2 ? trimmed : undefined;
  const searchTooShort = trimmed.length === 1;

  const { data, isLoading } = useUsers({ query, page, per_page: perPage });
  const rawUsers = data?.data ?? [];
  const totalPages = data?.meta?.last_page ?? 1;
  const totalItems = data?.meta?.total ?? rawUsers.length;

  // Client-side filtering by billing mode or suspension status if selected
  const users = rawUsers.filter((u) => {
    if (billingFilter !== 'all' && u.billing_mode !== billingFilter) return false;
    if (statusFilter === 'active' && u.is_suspended) return false;
    if (statusFilter === 'suspended' && !u.is_suspended) return false;
    return true;
  });

  // Calculate summary counts
  const totalCount = totalItems;
  const activeCount = rawUsers.filter((u) => !u.is_suspended).length;
  const suspendedCount = rawUsers.filter((u) => u.is_suspended).length;
  const invoiceCount = rawUsers.filter((u) => u.billing_mode === 'invoice').length;

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
            <UsersIcon className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Advertiser Accounts</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Search and manage advertiser balances, credit limits, and billing permissions.
            </p>
          </div>
        </div>
      </div>

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-card border border-border shadow-card p-5 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Total Advertisers</p>
            <p className="text-2xl font-extrabold text-foreground mt-1">{totalCount}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">Registered accounts</p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-muted-foreground shrink-0">
            <UsersIcon className="h-5 w-5" />
          </span>
        </div>

        <div className="rounded-2xl bg-card border border-border shadow-card p-5 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Active Accounts</p>
            <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">{activeCount}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">In good standing</p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 shrink-0">
            <UserCheck className="h-5 w-5" />
          </span>
        </div>

        <div className="rounded-2xl bg-card border border-border shadow-card p-5 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Suspended</p>
            <p className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 mt-1">{suspendedCount}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">Access restricted</p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 shrink-0">
            <UserX className="h-5 w-5" />
          </span>
        </div>

        <div className="rounded-2xl bg-card border border-border shadow-card p-5 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Invoice Mode</p>
            <p className="text-2xl font-extrabold text-primary mt-1">{invoiceCount}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">Post-paid credit terms</p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
            <FileText className="h-5 w-5" />
          </span>
        </div>
      </div>

      {/* ── Search & Filter Controls Card ── */}
      <div className="rounded-2xl bg-card border border-border shadow-card p-4 space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search bar */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search by advertiser name or email..."
              className="w-full h-9 rounded-xl border border-border bg-background pl-9 pr-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors placeholder:text-muted-foreground/60"
            />
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            <div className="flex items-center rounded-xl bg-muted/60 p-1 text-xs">
              <button
                onClick={() => setBillingFilter('all')}
                className={`px-3 py-1 rounded-lg font-medium transition-all ${
                  billingFilter === 'all' ? 'bg-background text-foreground font-semibold shadow-xs' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                All Billing
              </button>
              <button
                onClick={() => setBillingFilter('wallet')}
                className={`px-3 py-1 rounded-lg font-medium transition-all ${
                  billingFilter === 'wallet' ? 'bg-background text-foreground font-semibold shadow-xs' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Prepaid Wallet
              </button>
              <button
                onClick={() => setBillingFilter('invoice')}
                className={`px-3 py-1 rounded-lg font-medium transition-all ${
                  billingFilter === 'invoice' ? 'bg-background text-foreground font-semibold shadow-xs' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Invoice Credit
              </button>
            </div>

            <div className="flex items-center rounded-xl bg-muted/60 p-1 text-xs">
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1 rounded-lg font-medium transition-all ${
                  statusFilter === 'all' ? 'bg-background text-foreground font-semibold shadow-xs' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                All Status
              </button>
              <button
                onClick={() => setStatusFilter('active')}
                className={`px-3 py-1 rounded-lg font-medium transition-all ${
                  statusFilter === 'active' ? 'bg-background text-foreground font-semibold shadow-xs' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Active
              </button>
              <button
                onClick={() => setStatusFilter('suspended')}
                className={`px-3 py-1 rounded-lg font-medium transition-all ${
                  statusFilter === 'suspended' ? 'bg-background text-foreground font-semibold shadow-xs' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Suspended
              </button>
            </div>
          </div>
        </div>

        {searchTooShort && (
          <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
            ⚠️ Enter at least 2 characters to trigger backend search query.
          </p>
        )}
      </div>

      {/* ── Table ── */}
      <div className="rounded-2xl bg-card border border-border shadow-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground pl-5">
                Advertiser User
              </TableHead>
              <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground">
                Wallet Balance
              </TableHead>
              <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground">
                Billing Mode
              </TableHead>
              <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground">
                Credit Limit
              </TableHead>
              <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground">
                Campaigns
              </TableHead>
              <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground">
                Status
              </TableHead>
              <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground text-right pr-5">
                Action
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-16">
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <div className="h-5 w-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    <span className="text-xs">Loading advertiser records…</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-16">
                  <div className="flex flex-col items-center gap-3">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
                      <UsersIcon className="h-7 w-7 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-bold text-foreground text-sm">No advertiser accounts found</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Try adjusting your search query or status filter.</p>
                    </div>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              users.map((u) => (
                <TableRow key={u.uuid} className="border-b border-border/60 last:border-0 hover:bg-muted/20 transition-colors">
                  <TableCell className="pl-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary font-bold text-xs shrink-0">
                        {u.name ? u.name.slice(0, 2).toUpperCase() : 'US'}
                      </div>
                      <div className="truncate max-w-[200px]">
                        <Link
                          to={`/admin/users/${u.uuid}`}
                          className="font-semibold text-sm text-foreground hover:text-primary transition-colors block truncate"
                        >
                          {u.name}
                        </Link>
                        <span className="text-[11px] font-mono text-muted-foreground block truncate">{u.email}</span>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="py-4 font-mono text-xs font-semibold text-foreground">
                    {formatNaira(u.wallet?.available_balance_cents)}
                  </TableCell>

                  <TableCell className="py-4">
                    <Badge variant={u.billing_mode === 'invoice' ? 'primary' : 'outline'} className="capitalize text-[11px]">
                      {u.billing_mode === 'invoice' ? (
                        <span className="flex items-center gap-1">
                          <FileText className="h-3 w-3" /> Invoice
                        </span>
                      ) : (
                        <span className="flex items-center gap-1">
                          <Wallet className="h-3 w-3" /> Wallet
                        </span>
                      )}
                    </Badge>
                  </TableCell>

                  <TableCell className="py-4 font-mono text-xs text-muted-foreground">
                    {u.billing_mode === 'invoice' ? (
                      <span className="font-semibold text-foreground">{formatNaira(u.invoice_credit_limit_cents)}</span>
                    ) : (
                      '—'
                    )}
                  </TableCell>

                  <TableCell className="py-4 text-xs font-semibold text-foreground">
                    {u.campaigns_count ?? 0}
                  </TableCell>

                  <TableCell className="py-4">
                    <Badge variant={!u.is_suspended ? 'success' : 'destructive'} className="capitalize text-[11px]">
                      {u.is_suspended ? 'suspended' : 'active'}
                    </Badge>
                  </TableCell>

                  <TableCell className="text-right pr-5 py-4">
                    <Link to={`/admin/users/${u.uuid}`}>
                      <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground font-medium">
                        <Eye className="h-3.5 w-3.5" />
                        View Profile
                      </Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <OffsetPagination page={page} totalPages={totalPages} totalItems={totalItems} perPage={perPage} onPageChange={setPage} />
    </div>
  );
}
