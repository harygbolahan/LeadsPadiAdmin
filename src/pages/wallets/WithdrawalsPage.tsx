import { useState } from 'react';
import { Receipt } from 'lucide-react';
import { useAdminStore } from '@/stores/useAdminStore';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { formatNaira, formatDateTime } from '@/lib/formatters';

export function WithdrawalsPage() {
  const withdrawals = useAdminStore((s) => s.withdrawals);
  const approveWithdrawal = useAdminStore((s) => s.approveWithdrawal);
  const rejectWithdrawal = useAdminStore((s) => s.rejectWithdrawal);
  const markWithdrawalPaid = useAdminStore((s) => s.markWithdrawalPaid);
  const canReview = useAdminPermission('withdrawals.review');

  const [statusFilter, setStatusFilter] = useState('all');

  const filteredWithdrawals = withdrawals.filter(
    (w) => statusFilter === 'all' || w.status === statusFilter
  );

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
            Authorize bank payouts to advertiser accounts with sequential approval controls.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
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
            <TableHead>Withdrawal ID</TableHead>
            <TableHead>Organization</TableHead>
            <TableHead>Requested Amount (₦)</TableHead>
            <TableHead>Destination Bank & Account</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Requested Date</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredWithdrawals.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                No withdrawal requests found for this filter.
              </TableCell>
            </TableRow>
          ) : (
            filteredWithdrawals.map((w) => (
              <TableRow key={w.id}>
                <TableCell className="font-mono text-xs font-semibold text-foreground">{w.id}</TableCell>
                <TableCell className="text-xs font-medium">{w.organization_name}</TableCell>
                <TableCell className="font-mono text-xs font-bold text-foreground">
                  {formatNaira(w.amount_cents)}
                </TableCell>
                <TableCell className="text-xs">
                  <span className="font-semibold text-foreground">{w.bank_name}</span>
                  <span className="text-muted-foreground block text-[11px]">
                    {w.account_number} • {w.account_name}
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
                            onClick={() => rejectWithdrawal(w.id)}
                            className="h-7 text-xs border-rose-500/30 text-rose-600 hover:bg-rose-500/10"
                          >
                            Reject
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => approveWithdrawal(w.id)}
                            className="h-7 text-xs bg-sky-600 hover:bg-sky-700 text-white"
                          >
                            Approve Payout
                          </Button>
                        </>
                      )}

                      {/* Sequential Rule: Mark Paid only valid after Approve */}
                      {w.status === 'approved' && (
                        <Button
                          size="sm"
                          onClick={() => markWithdrawalPaid(w.id)}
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
    </div>
  );
}
