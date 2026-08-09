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
import { ConfirmModal } from '@/components/ui/ConfirmModal';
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

  // Confirmation Modal State
  const [confirmModalState, setConfirmModalState] = useState<{
    type: 'approve' | 'reject' | 'paid';
    uuid: string;
    userName: string;
    amountCents: number;
  } | null>(null);

  const handleConfirmAction = () => {
    if (!confirmModalState) return;
    const { type, uuid } = confirmModalState;
    if (type === 'approve') {
      approveWithdrawal.mutate(uuid);
    } else if (type === 'reject') {
      rejectWithdrawal.mutate(uuid);
    } else if (type === 'paid') {
      markWithdrawalPaid.mutate(uuid);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Receipt className="h-6 w-6 text-primary" />
            Withdrawals & Payout Queue
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Review and authorize wallet withdrawal payout requests submitted by advertisers.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border bg-card px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending Review</option>
          <option value="approved">Approved (Awaiting Transfer)</option>
          <option value="paid">Paid & Settled</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>User / Account</TableHead>
            <TableHead>Requested Amount</TableHead>
            <TableHead>Bank Destination</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Requested Date</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-8 text-muted-foreground text-xs">
                Loading payout requests...
              </TableCell>
            </TableRow>
          ) : withdrawals.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-8 text-muted-foreground text-xs">
                No withdrawal requests match the selected filter.
              </TableCell>
            </TableRow>
          ) : (
            withdrawals.map((w) => {
              const userName = w.wallet?.user?.name ?? `Wallet #${w.wallet_id}`;
              return (
                <TableRow key={w.uuid}>
                  <TableCell className="text-xs font-semibold text-foreground">{userName}</TableCell>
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
                              onClick={() =>
                                setConfirmModalState({
                                  type: 'reject',
                                  uuid: w.uuid,
                                  userName,
                                  amountCents: w.amount_cents,
                                })
                              }
                              className="h-7 text-xs border-rose-500/30 text-rose-600 hover:bg-rose-500/10"
                            >
                              Reject
                            </Button>
                            <Button
                              size="sm"
                              disabled={approveWithdrawal.isPending}
                              onClick={() =>
                                setConfirmModalState({
                                  type: 'approve',
                                  uuid: w.uuid,
                                  userName,
                                  amountCents: w.amount_cents,
                                })
                              }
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
                            onClick={() =>
                              setConfirmModalState({
                                type: 'paid',
                                uuid: w.uuid,
                                userName,
                                amountCents: w.amount_cents,
                              })
                            }
                            className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                          >
                            Mark Paid (Settled)
                          </Button>
                        )}
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>

      <OffsetPagination page={page} totalPages={totalPages} totalItems={totalItems} perPage={perPage} onPageChange={setPage} />

      {/* Confirmation Modal */}
      {confirmModalState && (
        <ConfirmModal
          isOpen={!!confirmModalState}
          onClose={() => setConfirmModalState(null)}
          onConfirm={handleConfirmAction}
          title={
            confirmModalState.type === 'approve'
              ? 'Approve Payout Request'
              : confirmModalState.type === 'reject'
              ? 'Reject Withdrawal Request'
              : 'Mark Payout as Settled'
          }
          description={
            confirmModalState.type === 'approve'
              ? `Are you sure you want to approve the ${formatNaira(
                  confirmModalState.amountCents,
                )} payout request for ${confirmModalState.userName}? This moves the withdrawal to approved payout status.`
              : confirmModalState.type === 'reject'
              ? `Are you sure you want to reject the ${formatNaira(
                  confirmModalState.amountCents,
                )} withdrawal request for ${confirmModalState.userName}?`
              : `Confirm that the off-platform bank transfer of ${formatNaira(
                  confirmModalState.amountCents,
                )} for ${confirmModalState.userName} has been executed and completed.`
          }
          variant={confirmModalState.type === 'reject' ? 'danger' : 'info'}
          confirmText={
            confirmModalState.type === 'approve'
              ? 'Confirm Approval'
              : confirmModalState.type === 'reject'
              ? 'Confirm Rejection'
              : 'Confirm Settled & Paid'
          }
        />
      )}
    </div>
  );
}
