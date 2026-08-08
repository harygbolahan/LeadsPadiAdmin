import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Building2,
  ArrowLeft,
  Wallet,
  AlertTriangle,
  Edit3,
  CheckCircle2,
  Ban,
  Users,
} from 'lucide-react';
import {
  useOrganization,
  useSuspendOrganization,
  useUnsuspendOrganization,
  useUpdateBillingMode,
  useUpdateCreditLimit,
} from '@/hooks/api/useOrganizations';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/Modal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { formatNaira, formatDateTime, centsToMajor, majorToCents } from '@/lib/formatters';

export function OrganizationDetailPage() {
  const { id: uuid } = useParams<{ id: string }>();

  const { data: org, isLoading } = useOrganization(uuid);
  const suspendOrg = useSuspendOrganization();
  const unsuspendOrg = useUnsuspendOrganization();
  const updateBillingMode = useUpdateBillingMode();
  const updateCreditLimit = useUpdateCreditLimit();

  const canManage = useAdminPermission('advertisers.manage');
  const canAdjustWallet = useAdminPermission('wallets.adjust');

  // Credit Limit Edit Modal
  const [isCreditModalOpen, setIsCreditModalOpen] = useState(false);
  const [newCreditLimitMajor, setNewCreditLimitMajor] = useState(0);
  const [confirmStep, setConfirmStep] = useState(false);

  // Confirmation Modals State
  const [confirmSuspendOpen, setConfirmSuspendOpen] = useState(false);
  const [confirmBillingOpen, setConfirmBillingOpen] = useState(false);

  if (isLoading || !org) {
    return <div className="text-center py-16 text-sm text-muted-foreground">Loading organization...</div>;
  }

  const handleOpenCreditModal = () => {
    setNewCreditLimitMajor(centsToMajor(org.invoice_credit_limit_cents ?? 0));
    setConfirmStep(false);
    setIsCreditModalOpen(true);
  };

  const handleSaveCreditLimit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmStep) {
      setConfirmStep(true);
      return;
    }
    updateCreditLimit.mutate(
      { uuid: org.uuid, credit_limit_cents: majorToCents(newCreditLimitMajor) },
      { onSuccess: () => setIsCreditModalOpen(false) },
    );
  };

  return (
    <div className="space-y-8">
      {/* Back link */}
      <Link
        to="/admin/organizations"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-medium"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Organizations Directory
      </Link>

      {/* Profile Header & Sensitive Actions */}
      <div className="rounded-2xl border bg-card p-6 shadow-xs space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary font-bold text-xl">
              <Building2 className="h-7 w-7" />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-xl font-bold text-foreground">{org.name}</h1>
                <Badge variant={!org.is_suspended ? 'success' : 'destructive'}>
                  {org.is_suspended ? 'suspended' : 'active'}
                </Badge>
                <Badge variant={org.billing_mode === 'invoice' ? 'primary' : 'outline'}>
                  Mode: {org.billing_mode}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Slug: <code className="font-mono">{org.slug}</code> • Member since {formatDateTime(org.created_at)}
              </p>
            </div>
          </div>

          {canManage && (
            <div className="flex items-center gap-2 border-t md:border-t-0 pt-4 md:pt-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmBillingOpen(true)}
                disabled={updateBillingMode.isPending}
                className="text-xs"
              >
                Switch to {org.billing_mode === 'wallet' ? 'Invoice' : 'Wallet'} Mode
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmSuspendOpen(true)}
                disabled={suspendOrg.isPending || unsuspendOrg.isPending}
                className={`text-xs gap-1 ${
                  !org.is_suspended
                    ? 'border-rose-500/30 text-rose-600 hover:bg-rose-500/10'
                    : 'border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/10'
                }`}
              >
                {!org.is_suspended ? (
                  <>
                    <Ban className="h-3.5 w-3.5" /> Suspend Org
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Unsuspend Org
                  </>
                )}
              </Button>
            </div>
          )}
        </div>

        {/* Financial Overview Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t text-xs">
          <div className="rounded-xl border bg-muted/20 p-4 flex items-center justify-between">
            <div>
              <span className="text-muted-foreground block text-[11px]">Wallet Balance</span>
              <span className="text-lg font-bold font-mono text-foreground">
                {formatNaira(org.wallet?.available_balance_cents)}
              </span>
            </div>
            {org.wallet && (
              <Link to={`/admin/wallets/${org.wallet.uuid}`}>
                <Button variant="ghost" size="sm" className="h-8 gap-1 text-primary">
                  <Wallet className="h-4 w-4" /> Wallet Detail →
                </Button>
              </Link>
            )}
          </div>

          <div className="rounded-xl border bg-muted/20 p-4 flex items-center justify-between">
            <div>
              <span className="text-muted-foreground block text-[11px]">Invoice Credit Limit</span>
              <span className="text-lg font-bold font-mono text-foreground">
                {org.billing_mode === 'invoice' ? formatNaira(org.invoice_credit_limit_cents) : 'N/A (Wallet Mode)'}
              </span>
            </div>
            {canAdjustWallet && org.billing_mode === 'invoice' && (
              <Button variant="ghost" size="sm" onClick={handleOpenCreditModal} className="h-8 gap-1">
                <Edit3 className="h-3.5 w-3.5" /> Edit Limit
              </Button>
            )}
          </div>

          <div className="rounded-xl border bg-muted/20 p-4">
            <span className="text-muted-foreground block text-[11px]">Activity Counts</span>
            <span className="text-sm font-semibold text-foreground">
              {org.campaigns_count ?? 0} Active Campaigns • {org.members_count ?? 0} Members
            </span>
          </div>
        </div>
      </div>

      {/* Members Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              Organization Members
            </h2>
            <p className="text-xs text-muted-foreground">
              Member accounts with access to this organization.
            </p>
          </div>
          <Badge variant="outline">{org.members?.length ?? 0} Members</Badge>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Joined At</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!org.members || org.members.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-6 text-muted-foreground text-xs">
                  No members on file for this organization.
                </TableCell>
              </TableRow>
            ) : (
              org.members.map((member) => (
                <TableRow key={member.uuid}>
                  <TableCell className="font-semibold text-foreground">{member.name}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{member.email}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">{member.pivot.role}</Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{formatDateTime(member.pivot.joined_at)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Edit Credit Limit Modal */}
      <Modal
        isOpen={isCreditModalOpen}
        onClose={() => setIsCreditModalOpen(false)}
        title="Edit Organization Credit Limit"
        description="Sensitive Action: Changing an invoice credit limit adjusts backend ledger balances on save."
      >
        <form onSubmit={handleSaveCreditLimit} className="space-y-4 pt-2">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 flex items-start gap-3 text-xs text-amber-700 dark:text-amber-300">
            <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <strong className="block">Ledger Impact Notice</strong>
              Updating the credit limit for {org.name} directly overwrites their available balance to match — this
              applies even though the org is billing-mode "{org.billing_mode}".
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              New Credit Limit (in Naira ₦)
            </label>
            <input
              type="number"
              step="1000"
              min="0"
              value={newCreditLimitMajor}
              onChange={(e) => setNewCreditLimitMajor(Number(e.target.value))}
              required
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm font-mono font-bold focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {confirmStep && (
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-xs text-primary font-semibold">
              ⚠️ Click "Confirm Ledger Adjustment" below to execute this change.
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button type="button" variant="outline" onClick={() => setIsCreditModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant={confirmStep ? 'destructive' : 'default'} disabled={updateCreditLimit.isPending}>
              {updateCreditLimit.isPending ? 'Saving...' : confirmStep ? 'Confirm Ledger Adjustment' : 'Save Credit Limit'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirmation Modal for Suspension */}
      <ConfirmModal
        isOpen={confirmSuspendOpen}
        onClose={() => setConfirmSuspendOpen(false)}
        onConfirm={() => (org.is_suspended ? unsuspendOrg.mutate(org.uuid) : suspendOrg.mutate(org.uuid))}
        title={!org.is_suspended ? `Suspend Organization: ${org.name}` : `Unsuspend Organization: ${org.name}`}
        description={
          !org.is_suspended
            ? 'Are you sure you want to suspend this organization? New org-scoped requests will start failing immediately; already-running campaigns keep running.'
            : 'Are you sure you want to reinstate and unsuspend this organization?'
        }
        variant={!org.is_suspended ? 'danger' : 'info'}
        confirmText={!org.is_suspended ? 'Confirm Suspension' : 'Confirm Unsuspension'}
      />

      {/* Confirmation Modal for Billing Mode */}
      <ConfirmModal
        isOpen={confirmBillingOpen}
        onClose={() => setConfirmBillingOpen(false)}
        onConfirm={() =>
          updateBillingMode.mutate({ uuid: org.uuid, billing_mode: org.billing_mode === 'wallet' ? 'invoice' : 'wallet' })
        }
        title="Switch Organization Billing Mode"
        description={`Are you sure you want to switch ${org.name} to ${
          org.billing_mode === 'wallet' ? 'Invoice' : 'Wallet'
        } mode?`}
        variant="warning"
        confirmText="Switch Billing Mode"
      />
    </div>
  );
}
