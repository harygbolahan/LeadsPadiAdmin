import { useState } from 'react';
import { Share2, CheckCircle2, XCircle, ShieldAlert, Clock } from 'lucide-react';
import {
  useReferralCommissions,
  useReferralPayouts,
  useApproveReferralPayout,
  useRejectReferralPayout,
} from '@/hooks/api/useReferrals';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Tabs } from '@/components/ui/Tabs';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { formatNaira, formatDateTime } from '@/lib/formatters';
import { ApiError } from '@/lib/apiClient';
import type { ReferralPayoutRequest } from '@/types/admin';

const STATUS_VARIANT: Record<string, 'success' | 'warning' | 'destructive' | 'outline'> = {
  pending: 'warning',
  claimed: 'outline',
  paid: 'success',
  approved: 'success',
  rejected: 'destructive',
};

export function ReferralsPage() {
  const canManage = useAdminPermission('referrals.manage');
  const [activeTab, setActiveTab] = useState<'payouts' | 'commissions'>('payouts');
  const [payoutStatus, setPayoutStatus] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [errorMsg, setErrorMsg] = useState('');
  const [reviewTarget, setReviewTarget] = useState<{ payout: ReferralPayoutRequest; action: 'approve' | 'reject' } | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const { data: payoutsPage, isLoading: payoutsLoading } = useReferralPayouts({ status: payoutStatus });
  const { data: commissionsPage, isLoading: commissionsLoading } = useReferralCommissions();
  const approvePayout = useApproveReferralPayout();
  const rejectPayout = useRejectReferralPayout();

  const payouts = payoutsPage?.data ?? [];
  const commissions = commissionsPage?.data ?? [];

  const handleExecuteReview = async () => {
    if (!reviewTarget) return;
    setErrorMsg('');
    try {
      if (reviewTarget.action === 'approve') {
        await approvePayout.mutateAsync(reviewTarget.payout.id);
      } else {
        await rejectPayout.mutateAsync({ id: reviewTarget.payout.id, reason: rejectReason.trim() || undefined });
      }
      setReviewTarget(null);
      setRejectReason('');
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Share2 className="h-6 w-6" />
            </div>
            Referral Program
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Review accrued commissions and approve or reject payout claims. Program rules live in Platform Settings.
          </p>
        </div>
      </div>

      {!canManage ? (
        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-8 text-center space-y-3">
          <div className="mx-auto w-12 h-12 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h3 className="text-base font-semibold text-foreground">Access Restricted</h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            You do not have administrative permissions for the referral program (<code className="font-mono text-xs">referrals.manage</code>).
          </p>
        </div>
      ) : (
        <>
          <Tabs
            tabs={[
              { id: 'payouts', label: 'Payout Queue' },
              { id: 'commissions', label: 'Commission Ledger' },
            ]}
            activeTab={activeTab}
            onChange={(id) => setActiveTab(id as 'payouts' | 'commissions')}
            className="mb-2"
          />

          {errorMsg && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-600 dark:text-rose-400">
              {errorMsg}
            </div>
          )}

          {activeTab === 'payouts' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 bg-muted/40 p-1 rounded-xl border border-border w-fit">
                {(['pending', 'approved', 'rejected'] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => setPayoutStatus(s)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize transition-all ${
                      payoutStatus === s ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>

              <div className="rounded-2xl bg-card border border-border shadow-card overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                      {['User', 'Amount', 'Status', 'Requested'].map((col, i) => (
                        <TableHead key={col} className={`font-semibold text-[11px] uppercase tracking-wider text-muted-foreground ${i === 0 ? 'pl-5' : ''}`}>
                          {col}
                        </TableHead>
                      ))}
                      <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground text-right pr-5">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payoutsLoading ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-16 text-xs text-muted-foreground">Loading…</TableCell>
                      </TableRow>
                    ) : payouts.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-16">
                          <div className="flex flex-col items-center gap-2">
                            <Clock className="h-6 w-6 text-muted-foreground" />
                            <p className="text-sm font-semibold text-foreground">No {payoutStatus} payout requests</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      payouts.map((p) => (
                        <TableRow key={p.id} className="border-b border-border/60 last:border-0">
                          <TableCell className="pl-5 py-4">
                            <span className="font-semibold text-sm text-foreground block">{p.user?.name}</span>
                            <span className="text-[11px] text-muted-foreground">{p.user?.email}</span>
                          </TableCell>
                          <TableCell className="py-4">
                            <span className="text-sm font-bold font-mono text-foreground">{formatNaira(p.amount_cents)}</span>
                          </TableCell>
                          <TableCell className="py-4">
                            <Badge variant={STATUS_VARIANT[p.status]} className="text-[11px] capitalize">{p.status}</Badge>
                            {p.rejected_reason && <p className="text-[11px] text-muted-foreground mt-1 max-w-[200px]">{p.rejected_reason}</p>}
                          </TableCell>
                          <TableCell className="py-4 text-xs text-muted-foreground">{formatDateTime(p.created_at)}</TableCell>
                          <TableCell className="text-right pr-5 py-4">
                            {p.status === 'pending' && (
                              <div className="flex items-center justify-end gap-1.5">
                                <Button
                                  size="sm"
                                  onClick={() => setReviewTarget({ payout: p, action: 'approve' })}
                                  className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] px-3 h-8"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setReviewTarget({ payout: p, action: 'reject' })}
                                  className="gap-1.5 border-rose-500/30 text-rose-600 hover:bg-rose-500/10 text-[11px] px-3 h-8"
                                >
                                  <XCircle className="h-3.5 w-3.5" /> Reject
                                </Button>
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}

          {activeTab === 'commissions' && (
            <div className="rounded-2xl bg-card border border-border shadow-card overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 hover:bg-muted/30">
                    {['Referrer', 'Referred User', 'Source', 'Amount', 'Status', 'Accrued'].map((col, i) => (
                      <TableHead key={col} className={`font-semibold text-[11px] uppercase tracking-wider text-muted-foreground ${i === 0 ? 'pl-5' : ''}`}>
                        {col}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {commissionsLoading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-16 text-xs text-muted-foreground">Loading…</TableCell>
                    </TableRow>
                  ) : commissions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-16 text-sm font-semibold text-foreground">
                        No referral commissions have accrued yet
                      </TableCell>
                    </TableRow>
                  ) : (
                    commissions.map((c) => (
                      <TableRow key={c.id} className="border-b border-border/60 last:border-0">
                        <TableCell className="pl-5 py-4">
                          <span className="font-semibold text-sm text-foreground block">{c.referrer?.name}</span>
                          <span className="text-[11px] text-muted-foreground">@{c.referrer?.username}</span>
                        </TableCell>
                        <TableCell className="py-4">
                          <span className="text-sm text-foreground block">{c.referred_user?.name}</span>
                          <span className="text-[11px] text-muted-foreground">@{c.referred_user?.username}</span>
                        </TableCell>
                        <TableCell className="py-4">
                          <Badge variant="outline" className="text-[11px]">
                            {c.source_type === 'first_funding' ? 'First Funding' : 'Recurring'}
                          </Badge>
                        </TableCell>
                        <TableCell className="py-4">
                          <span className="text-sm font-bold font-mono text-foreground">{formatNaira(c.amount_cents)}</span>
                        </TableCell>
                        <TableCell className="py-4">
                          <Badge variant={STATUS_VARIANT[c.status]} className="text-[11px] capitalize">{c.status}</Badge>
                        </TableCell>
                        <TableCell className="py-4 text-xs text-muted-foreground">{formatDateTime(c.created_at)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </>
      )}

      <ConfirmModal
        isOpen={reviewTarget?.action === 'approve'}
        onClose={() => setReviewTarget(null)}
        onConfirm={handleExecuteReview}
        title="Approve Referral Payout"
        description={`Credit ${reviewTarget?.payout.user?.name ?? 'this user'}'s wallet with ${reviewTarget ? formatNaira(reviewTarget.payout.amount_cents) : ''}? This happens immediately.`}
        confirmText="Approve & Credit"
        variant="info"
        isLoading={approvePayout.isPending}
      />

      {reviewTarget?.action === 'reject' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => { setReviewTarget(null); setRejectReason(''); }}>
          <div
            className="w-full max-w-sm rounded-2xl bg-card border border-border shadow-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <h3 className="text-base font-bold text-foreground">Reject Referral Payout</h3>
              <p className="text-xs text-muted-foreground mt-1">
                The bundled commission for {reviewTarget.payout.user?.name} reverts to pending and can be claimed again later.
              </p>
            </div>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Optional reason…"
              className="w-full rounded-xl border border-input bg-background p-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
            />
            <div className="flex items-center justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => { setReviewTarget(null); setRejectReason(''); }}>
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={rejectPayout.isPending}
                onClick={handleExecuteReview}
                className="bg-rose-600 hover:bg-rose-700 text-white"
              >
                {rejectPayout.isPending ? 'Rejecting…' : 'Reject Payout'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
