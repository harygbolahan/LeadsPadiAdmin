import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Search, Eye } from 'lucide-react';
import { useAdminStore } from '@/stores/useAdminStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { OffsetPagination } from '@/components/ui/Pagination';
import { formatNaira } from '@/lib/formatters';

export function OrganizationListPage() {
  const organizations = useAdminStore((s) => s.organizations);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 10;

  const filteredOrgs = useMemo(() => {
    return organizations.filter(
      (o) =>
        o.name.toLowerCase().includes(search.toLowerCase()) ||
        o.slug.toLowerCase().includes(search.toLowerCase()) ||
        o.member_email.toLowerCase().includes(search.toLowerCase())
    );
  }, [organizations, search]);

  const totalPages = Math.ceil(filteredOrgs.length / perPage) || 1;
  const paginatedOrgs = filteredOrgs.slice((page - 1) * perPage, page * perPage);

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
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search organization name, slug, or member email..."
          className="w-full rounded-lg border bg-card pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Organization Name</TableHead>
            <TableHead>Primary Member Email</TableHead>
            <TableHead>Wallet Balance (₦)</TableHead>
            <TableHead>Billing Mode</TableHead>
            <TableHead>Credit Limit (₦)</TableHead>
            <TableHead>Campaigns</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {paginatedOrgs.length === 0 ? (
            <TableRow>
              <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                No organization accounts found.
              </TableCell>
            </TableRow>
          ) : (
            paginatedOrgs.map((o) => (
              <TableRow key={o.id}>
                <TableCell className="font-semibold text-foreground">
                  <Link to={`/admin/organizations/${o.id}`} className="hover:text-primary transition-colors">
                    {o.name}
                  </Link>
                  <span className="text-[11px] font-mono text-muted-foreground block">{o.slug}</span>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{o.member_email}</TableCell>
                <TableCell className="font-mono text-xs font-semibold text-foreground">
                  {formatNaira(o.wallet_balance_cents)}
                </TableCell>
                <TableCell>
                  <Badge variant={o.billing_mode === 'invoice' ? 'primary' : 'outline'}>
                    {o.billing_mode}
                  </Badge>
                </TableCell>
                <TableCell className="font-mono text-xs">
                  {o.billing_mode === 'invoice' ? formatNaira(o.credit_limit_cents) : '—'}
                </TableCell>
                <TableCell className="text-xs font-medium">{o.campaigns_count} active</TableCell>
                <TableCell>
                  <Badge variant={o.status === 'active' ? 'success' : 'destructive'}>
                    {o.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Link to={`/admin/organizations/${o.id}`}>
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

      <OffsetPagination
        page={page}
        totalPages={totalPages}
        totalItems={filteredOrgs.length}
        perPage={perPage}
        onPageChange={setPage}
      />
    </div>
  );
}
