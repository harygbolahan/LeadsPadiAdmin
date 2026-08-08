import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Search, Eye } from 'lucide-react';
import { useOrganizations } from '@/hooks/api/useOrganizations';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { OffsetPagination } from '@/components/ui/Pagination';
import { formatNaira } from '@/lib/formatters';

export function OrganizationListPage() {
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 10;

  // Backend rejects a 1-character `query` with SEARCH_QUERY_TOO_SHORT — only send it once it's 0 or 2+ chars.
  const trimmed = searchInput.trim();
  const query = trimmed.length === 0 || trimmed.length >= 2 ? trimmed : undefined;
  const searchTooShort = trimmed.length === 1;

  const { data, isLoading } = useOrganizations({ query, page, per_page: perPage });
  const orgs = data?.data ?? [];
  const totalPages = data?.meta?.last_page ?? 1;
  const totalItems = data?.meta?.total ?? orgs.length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Building2 className="h-6 w-6 text-primary" />
            Advertiser Organizations
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Search and manage corporate advertiser accounts, balances, and billing modes.
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="max-w-md space-y-1">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
            placeholder="Search organization name, slug, or member email..."
            className="w-full rounded-lg border bg-card pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        {searchTooShort && (
          <p className="text-[11px] text-amber-600 dark:text-amber-400">Enter at least 2 characters to search.</p>
        )}
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Organization Name</TableHead>
            <TableHead>Wallet Balance</TableHead>
            <TableHead>Billing Mode</TableHead>
            <TableHead>Credit Limit</TableHead>
            <TableHead>Campaigns (Active)</TableHead>
            <TableHead>Members</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={8} className="text-center py-8 text-muted-foreground text-xs">
                Loading organizations...
              </TableCell>
            </TableRow>
          ) : orgs.length === 0 ? (
            <TableRow>
              <TableCell colSpan={8} className="text-center py-8 text-muted-foreground text-xs">
                No organization accounts found.
              </TableCell>
            </TableRow>
          ) : (
            orgs.map((o) => (
              <TableRow key={o.uuid}>
                <TableCell className="font-semibold text-foreground">
                  <Link to={`/admin/organizations/${o.uuid}`} className="hover:text-primary transition-colors">
                    {o.name}
                  </Link>
                  <span className="text-[11px] font-mono text-muted-foreground block">{o.slug}</span>
                </TableCell>
                <TableCell className="font-mono text-xs font-semibold text-foreground">
                  {formatNaira(o.wallet?.available_balance_cents)}
                </TableCell>
                <TableCell>
                  <Badge variant={o.billing_mode === 'invoice' ? 'primary' : 'outline'}>{o.billing_mode}</Badge>
                </TableCell>
                <TableCell className="font-mono text-xs">
                  {o.billing_mode === 'invoice' ? formatNaira(o.invoice_credit_limit_cents) : '—'}
                </TableCell>
                <TableCell className="text-xs font-medium">{o.campaigns_count ?? 0}</TableCell>
                <TableCell className="text-xs font-medium">{o.members_count ?? 0}</TableCell>
                <TableCell>
                  <Badge variant={!o.is_suspended ? 'success' : 'destructive'}>
                    {o.is_suspended ? 'suspended' : 'active'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Link to={`/admin/organizations/${o.uuid}`}>
                    <Button variant="ghost" size="sm" className="h-8 gap-1">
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

      <OffsetPagination page={page} totalPages={totalPages} totalItems={totalItems} perPage={perPage} onPageChange={setPage} />
    </div>
  );
}
