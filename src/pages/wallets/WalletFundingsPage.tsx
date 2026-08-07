import React, { useState } from 'react';
import { Wallet, ExternalLink } from 'lucide-react';
import { useAdminStore } from '@/stores/useAdminStore';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/Modal';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { formatNaira, formatDateTime } from '@/lib/formatters';

export function WalletFundingsPage() {
  const fundings = useAdminStore((s) => s.fundings);
  const confirmFunding = useAdminStore((s) => s.confirmFunding);
  const rejectFunding = useAdminStore((s) => s.rejectFunding);
  const canAdjust = useAdminPermission('wallets.adjust');

  const [selectedProofUrl, setSelectedProofUrl] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const handleRejectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectId) return;
    rejectFunding(rejectId, rejectReason);
    setRejectId(null);
    setRejectReason('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Wallet className="h-6 w-6 text-primary" />
            Wallet Funding Proofs Queue
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Review and confirm manual bank wire transfer receipts submitted by advertisers.
          </p>
        </div>
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Wire Reference</TableHead>
            <TableHead>Organization</TableHead>
            <TableHead>Deposit Amount (₦)</TableHead>
            <TableHead>Wire Proof Document</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Submitted Date</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {fundings.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                No funding proofs submitted.
              </TableCell>
            </TableRow>
          ) : (
            fundings.map((f) => (
              <TableRow key={f.id}>
                <TableCell className="font-mono font-semibold text-foreground">{f.reference}</TableCell>
                <TableCell className="text-xs font-medium">{f.organization_name}</TableCell>
                <TableCell className="font-mono text-xs font-bold text-foreground">
                  {formatNaira(f.amount_cents)}
                </TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedProofUrl(f.proof_url)}
                    className="h-7 text-xs text-primary hover:underline gap-1"
                  >
                    View Receipt Image <ExternalLink className="h-3 w-3" />
                  </Button>
                </TableCell>
                <TableCell>
                  <Badge variant={f.status === 'confirmed' ? 'success' : f.status === 'rejected' ? 'destructive' : 'warning'}>
                    {f.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{formatDateTime(f.created_at)}</TableCell>
                <TableCell className="text-right">
                  {canAdjust && f.status === 'pending' && (
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setRejectId(f.id);
                          setRejectReason('');
                        }}
                        className="h-7 text-xs border-rose-500/30 text-rose-600 hover:bg-rose-500/10"
                      >
                        Reject Wire
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => confirmFunding(f.id)}
                        className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                      >
                        Confirm Funds Deposit
                      </Button>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {/* Proof Image Viewer Modal */}
      <Modal
        isOpen={!!selectedProofUrl}
        onClose={() => setSelectedProofUrl(null)}
        title="Bank Wire Proof Receipt"
        maxWidth="lg"
      >
        <div className="space-y-4">
          {selectedProofUrl && (
            <img
              src={selectedProofUrl}
              alt="Proof receipt"
              className="w-full h-80 object-cover rounded-xl border shadow-inner"
            />
          )}
          <div className="flex justify-end">
            <Button variant="outline" onClick={() => setSelectedProofUrl(null)}>
              Close Preview
            </Button>
          </div>
        </div>
      </Modal>

      {/* Reject Funding Proof Modal */}
      <Modal
        isOpen={!!rejectId}
        onClose={() => setRejectId(null)}
        title="Reject Bank Transfer Proof"
        description="Provide a rejection reason for the advertiser."
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4 pt-2">
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Rejection Reason
            </label>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Unreadable receipt image or wire reference mismatch..."
              required
              className="w-full rounded-lg border bg-background p-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button type="button" variant="outline" onClick={() => setRejectId(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive">
              Confirm Rejection
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
