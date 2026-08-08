import { useState } from 'react';
import { Receipt } from 'lucide-react';
import {
  useWithdrawals,
  useApproveWithdrawal,
  useRejectWithdrawal,
  useMarkWithdrawalPaid,
} from '@/hooks/api/useWallets';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { OffsetPagination } from '@/components/ui/Pagination';
import { formatNaira, formatDateTime } from '@/lib/formatters';

export function WithdrawalsPage() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const perPage = 10;

  const { data, isLoading } = useWithdrawals({ status: statusFilter === 'all' ? undefined : statusFilter, page, per_page: perPage });
  const approveWithdrawal = useApproveWithdrawal();
  const rejectWithdrawal = useRejectWithdrawal();
  const markWithdrawalPaid = useMarkWithdrawalPaid();
  const canReview = useAdminPermission('withdrawals.review');

  const withdrawals = data?.data ?? [];
  const totalPages = data?.meta?.last_page ?? 1;
  const totalItems = data?.meta?.total ?? withdrawals.length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Receipt className="h-6 w-6 text-primary" />
            Withdrawals Payout Queue
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Authorize bank payouts to advertiser accounts. Payouts themselves are executed manually off-platform —
            these actions only track review status.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border bg-card px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved (Awaiting Payout)</option>
          <option value="paid">Paid</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Organization</TableHead>
            <TableHead>Requested Amount</TableHead>
            <TableHead>Destination</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Requested Date</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-8 text-muted-foreground text-xs">
                Loading withdrawals...
              </TableCell>
            </TableRow>
          ) : withdrawals.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                No withdrawal requests found for this filter.
              </TableCell>
            </TableRow>
          ) : (
            withdrawals.map((w) => (
              <TableRow key={w.uuid}>
                <TableCell className="text-xs font-medium">{w.wallet?.organization?.name ?? `Wallet #${w.wallet_id}`}</TableCell>
                <TableCell className="font-mono text-xs font-bold text-foreground">
                  {formatNaira(w.amount_cents)}
                </TableCell>
                <TableCell className="text-xs">
                  <span className="font-semibold text-foreground">{w.destination_details?.bank_name ?? '—'}</span>
                  <span className="text-muted-foreground block text-[11px]">
                    {w.destination_details?.account_number} • {w.destination_details?.account_name}
                  </span>
                </TableCell>
                <TableCell>
                  <Badge
                    variant={
                      w.status === 'paid'
                        ? 'success'
                        : w.status === 'approved'
                        ? 'info'
                        : w.status === 'rejected'
                        ? 'destructive'
                        : 'warning'
                    }
                  >
                    {w.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{formatDateTime(w.created_at)}</TableCell>
                <TableCell className="text-right">
                  {canReview && (
                    <div className="flex items-center justify-end gap-2">
                      {w.status === 'pending' && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={rejectWithdrawal.isPending}
                            onClick={() => rejectWithdrawal.mutate(w.uuid)}
                            className="h-7 text-xs border-rose-500/30 text-rose-600 hover:bg-rose-500/10"
                          >
                            Reject
                          </Button>
                          <Button
                            size="sm"
                            disabled={approveWithdrawal.isPending}
                            onClick={() => approveWithdrawal.mutate(w.uuid)}
                            className="h-7 text-xs bg-sky-600 hover:bg-sky-700 text-white"
                          >
                            Approve Payout
                          </Button>
                        </>
                      )}

                      {w.status === 'approved' && (
                        <Button
                          size="sm"
                          disabled={markWithdrawalPaid.isPending}
                          onClick={() => markWithdrawalPaid.mutate(w.uuid)}
                          className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                          Mark Paid (Settled)
                        </Button>
                      )}
                    </div>
                  )}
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
