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
} from 'lucide-react';
import { useAdminStore } from '@/stores/useAdminStore';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/Modal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { formatNaira, formatDateTime, centsToMajor, majorToCents } from '@/lib/formatters';

export function OrganizationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const orgId = Number(id);

  const organizations = useAdminStore((s) => s.organizations);
  const toggleOrgSuspension = useAdminStore((s) => s.toggleOrgSuspension);
  const toggleOrgBillingMode = useAdminStore((s) => s.toggleOrgBillingMode);
  const updateOrgCreditLimit = useAdminStore((s) => s.updateOrgCreditLimit);

  const invoices = useAdminStore((s) => s.invoices);
  const voidInvoice = useAdminStore((s) => s.voidInvoice);
  const markInvoicePaid = useAdminStore((s) => s.markInvoicePaid);

  const canManage = useAdminPermission('advertisers.manage');

  const org = organizations.find((o) => o.id === orgId) || organizations[0];
  const orgInvoices = invoices.filter((inv) => inv.organization_id === org.id);

  // Credit Limit Edit Modal
  const [isCreditModalOpen, setIsCreditModalOpen] = useState(false);
  const [newCreditLimitMajor, setNewCreditLimitMajor] = useState(centsToMajor(org.credit_limit_cents));
  const [confirmStep, setConfirmStep] = useState(false);

  // Confirmation Modals State
  const [confirmSuspendOpen, setConfirmSuspendOpen] = useState(false);
  const [confirmBillingOpen, setConfirmBillingOpen] = useState(false);
  const [voidInvoiceId, setVoidInvoiceId] = useState<string | null>(null);

  const handleOpenCreditModal = () => {
    setNewCreditLimitMajor(centsToMajor(org.credit_limit_cents));
    setConfirmStep(false);
    setIsCreditModalOpen(true);
  };

  const handleSaveCreditLimit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmStep) {
      setConfirmStep(true);
      return;
    }
    updateOrgCreditLimit(org.id, majorToCents(newCreditLimitMajor));
    setIsCreditModalOpen(false);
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
                <Badge variant={org.status === 'active' ? 'success' : 'destructive'}>
                  {org.status}
                </Badge>
                <Badge variant={org.billing_mode === 'invoice' ? 'primary' : 'outline'}>
                  Mode: {org.billing_mode}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Slug: <code className="font-mono">{org.slug}</code> • Contact: {org.member_email} • Member since {formatDateTime(org.created_at)}
              </p>
            </div>
          </div>

          {canManage && (
            <div className="flex items-center gap-2 border-t md:border-t-0 pt-4 md:pt-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmBillingOpen(true)}
                className="text-xs"
              >
                Switch to {org.billing_mode === 'wallet' ? 'Invoice' : 'Wallet'} Mode
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmSuspendOpen(true)}
                className={`text-xs gap-1 ${
                  org.status === 'active'
                    ? 'border-rose-500/30 text-rose-600 hover:bg-rose-500/10'
                    : 'border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/10'
                }`}
              >
                {org.status === 'active' ? (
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
                {formatNaira(org.wallet_balance_cents)}
              </span>
            </div>
            <Link to={`/admin/wallets/${org.id}`}>
              <Button variant="ghost" size="sm" className="h-8 gap-1 text-primary">
                <Wallet className="h-4 w-4" /> Wallet Detail →
              </Button>
            </Link>
          </div>

          <div className="rounded-xl border bg-muted/20 p-4 flex items-center justify-between">
            <div>
              <span className="text-muted-foreground block text-[11px]">Invoice Credit Limit</span>
              <span className="text-lg font-bold font-mono text-foreground">
                {org.billing_mode === 'invoice' ? formatNaira(org.credit_limit_cents) : 'N/A (Wallet Mode)'}
              </span>
            </div>
            {canManage && org.billing_mode === 'invoice' && (
              <Button variant="ghost" size="sm" onClick={handleOpenCreditModal} className="h-8 gap-1">
                <Edit3 className="h-3.5 w-3.5" /> Edit Limit
              </Button>
            )}
          </div>

          <div className="rounded-xl border bg-muted/20 p-4">
            <span className="text-muted-foreground block text-[11px]">Activity Counts</span>
            <span className="text-sm font-semibold text-foreground">
              {org.campaigns_count} Campaigns • {org.members_count} Organization Members
            </span>
          </div>
        </div>
      </div>

      {/* Embedded Invoices Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-foreground">Organization Billing & Invoices</h2>
            <p className="text-xs text-muted-foreground">
              Scaffolded invoice actions (Void & Mark-Paid) inline for invoice-mode advertisers.
            </p>
          </div>
          <Badge variant="outline">{orgInvoices.length} Invoices</Badge>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice ID</TableHead>
              <TableHead>Amount (₦)</TableHead>
              <TableHead>Due Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created At</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orgInvoices.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-6 text-muted-foreground text-xs">
                  No invoices on file for this organization.
                </TableCell>
              </TableRow>
            ) : (
              orgInvoices.map((inv) => (
                <TableRow key={inv.id}>
                  <TableCell className="font-mono font-semibold text-foreground">{inv.id}</TableCell>
                  <TableCell className="font-mono text-xs font-bold">{formatNaira(inv.amount_cents)}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{inv.due_date}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        inv.status === 'paid'
                          ? 'success'
                          : inv.status === 'void'
                          ? 'destructive'
                          : 'warning'
                      }
                    >
                      {inv.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{formatDateTime(inv.created_at)}</TableCell>
                  <TableCell className="text-right">
                    {canManage && inv.status === 'unpaid' && (
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setVoidInvoiceId(inv.id)}
                          className="h-7 text-xs border-rose-500/30 text-rose-600 hover:bg-rose-500/10"
                        >
                          Void Invoice
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => markInvoicePaid(inv.id)}
                          className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                          Mark Paid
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
              Updating credit limit for invoice-mode advertiser {org.name} recalculates overdraft headroom immediately.
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              New Credit Limit (in Naira ₦)
            </label>
            <input
              type="number"
              step="1000"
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
            <Button type="submit" variant={confirmStep ? 'destructive' : 'default'}>
              {confirmStep ? 'Confirm Ledger Adjustment' : 'Save Credit Limit'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirmation Modal for Suspension */}
      <ConfirmModal
        isOpen={confirmSuspendOpen}
        onClose={() => setConfirmSuspendOpen(false)}
        onConfirm={() => toggleOrgSuspension(org.id)}
        title={org.status === 'active' ? `Suspend Organization: ${org.name}` : `Unsuspend Organization: ${org.name}`}
        description={
          org.status === 'active'
            ? 'Are you sure you want to suspend this organization? Active campaigns will be paused and ad serving disabled.'
            : 'Are you sure you want to reinstate and unsuspend this organization?'
        }
        variant={org.status === 'active' ? 'danger' : 'info'}
        confirmText={org.status === 'active' ? 'Confirm Suspension' : 'Confirm Unsuspension'}
      />

      {/* Confirmation Modal for Billing Mode */}
      <ConfirmModal
        isOpen={confirmBillingOpen}
        onClose={() => setConfirmBillingOpen(false)}
        onConfirm={() => toggleOrgBillingMode(org.id, org.billing_mode === 'wallet' ? 'invoice' : 'wallet')}
        title="Switch Organization Billing Mode"
        description={`Are you sure you want to switch ${org.name} to ${
          org.billing_mode === 'wallet' ? 'Invoice' : 'Wallet'
        } mode?`}
        variant="warning"
        confirmText="Switch Billing Mode"
      />

      {/* Confirmation Modal for Void Invoice */}
      <ConfirmModal
        isOpen={!!voidInvoiceId}
        onClose={() => setVoidInvoiceId(null)}
        onConfirm={() => voidInvoiceId && voidInvoice(voidInvoiceId)}
        title="Void Unpaid Invoice"
        description="Are you sure you want to mark this invoice as void? This action is irreversible."
        variant="danger"
        confirmText="Void Invoice"
      />
    </div>
  );
}
