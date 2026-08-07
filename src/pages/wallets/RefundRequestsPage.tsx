import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useAdminStore } from '@/stores/useAdminStore';
import { Badge } from '@/components/ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { formatNaira, formatDateTime } from '@/lib/formatters';

export function RefundRequestsPage() {
  const refundRequests = useAdminStore((s) => s.refundRequests);
  const [statusFilter, setStatusFilter] = useState('all');

  const filteredRefunds = refundRequests.filter(
    (r) => statusFilter === 'all' || r.status === statusFilter
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <RotateCcw className="h-6 w-6 text-primary" />
            Refund Requests Queue
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Review deposit refund claims surfaced from wire transfers.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border bg-card px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="all">All Refund Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Request ID</TableHead>
            <TableHead>Funding Ref</TableHead>
            <TableHead>Organization</TableHead>
            <TableHead>Amount (₦)</TableHead>
            <TableHead>Reason</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Date</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredRefunds.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-8 text-muted-foreground text-xs">
                No refund requests match this filter.
              </TableCell>
            </TableRow>
          ) : (
            filteredRefunds.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-mono text-xs font-semibold text-foreground">{r.id}</TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">{r.funding_id}</TableCell>
                <TableCell className="text-xs font-medium">{r.organization_name}</TableCell>
                <TableCell className="font-mono text-xs font-bold">{formatNaira(r.amount_cents)}</TableCell>
                <TableCell className="text-xs text-muted-foreground max-w-xs">{r.reason}</TableCell>
                <TableCell>
                  <Badge variant={r.status === 'approved' ? 'success' : r.status === 'rejected' ? 'destructive' : 'warning'}>
                    {r.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{formatDateTime(r.created_at)}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
