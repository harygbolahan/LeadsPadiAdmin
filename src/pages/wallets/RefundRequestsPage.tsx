import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useRefundRequests } from '@/hooks/api/useWallets';
import { Badge } from '@/components/ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { OffsetPagination } from '@/components/ui/Pagination';
import { formatNaira, formatDateTime } from '@/lib/formatters';

export function RefundRequestsPage() {
  const [statusFilter, setStatusFilter] = useState<'all' | 'partial' | 'full'>('all');
  const [page, setPage] = useState(1);
  const perPage = 10;

  const { data, isLoading } = useRefundRequests({ status: statusFilter === 'all' ? undefined : statusFilter, page, per_page: perPage });
  const refunds = data?.data ?? [];
  const totalPages = data?.meta?.last_page ?? 1;
  const totalItems = data?.meta?.total ?? refunds.length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <RotateCcw className="h-6 w-6 text-primary" />
            Refund Requests
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Read-only visibility into fundings with refund activity — refunds themselves are applied by other
            processes, there is no approve/reject action here.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as typeof statusFilter);
            setPage(1);
          }}
          className="rounded-lg border bg-card px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="all">All Refund Statuses</option>
          <option value="partial">Partial</option>
          <option value="full">Full</option>
        </select>
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Funding Reference</TableHead>
            <TableHead>Organization</TableHead>
            <TableHead>Gross Amount</TableHead>
            <TableHead>Refunded</TableHead>
            <TableHead>Refund Status</TableHead>
            <TableHead>Date</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-8 text-muted-foreground text-xs">
                Loading refund requests...
              </TableCell>
            </TableRow>
          ) : refunds.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-8 text-muted-foreground text-xs">
                No refund requests match this filter.
              </TableCell>
            </TableRow>
          ) : (
            refunds.map((r) => (
              <TableRow key={r.uuid}>
                <TableCell className="font-mono text-xs font-semibold text-foreground">
                  {r.provider_reference ?? r.uuid}
                </TableCell>
                <TableCell className="text-xs font-medium">{r.wallet?.organization?.name ?? `Wallet #${r.wallet_id}`}</TableCell>
                <TableCell className="font-mono text-xs font-bold">{formatNaira(r.gross_amount_cents)}</TableCell>
                <TableCell className="font-mono text-xs font-bold text-rose-600 dark:text-rose-400">
                  {formatNaira(r.refunded_amount_cents)}
                </TableCell>
                <TableCell>
                  <Badge variant={r.refund_status === 'full' ? 'destructive' : 'warning'}>{r.refund_status}</Badge>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{formatDateTime(r.created_at)}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <OffsetPagination page={page} totalPages={totalPages} totalItems={totalItems} perPage={perPage} onPageChange={setPage} />
    </div>
  );
}
