import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  User as UserIcon,
  ArrowLeft,
  Wallet,
  AlertTriangle,
  Edit3,
  CheckCircle2,
  Ban,
  Building2,
  FileText,
  Calendar,
  Layers,
  Receipt,
  ChevronRight,
  Trash2,
  AtSign,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import {
  useUser,
  useSuspendUser,
  useUnsuspendUser,
  useUpdateBillingMode,
  useUpdateCreditLimit,
  useUpdateUser,
  useDeleteUser,
  type UpdateUserPayload,
} from '@/hooks/api/useUsers';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/Modal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { formatNaira, formatDateTime, centsToMajor, majorToCents } from '@/lib/formatters';

export function UserDetailPage() {
  const { id: uuid } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: user, isLoading } = useUser(uuid);
  const suspendUser = useSuspendUser();
  const unsuspendUser = useUnsuspendUser();
  const updateBillingMode = useUpdateBillingMode();
  const updateCreditLimit = useUpdateCreditLimit();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();

  const canManage = useAdminPermission('users.manage');
  const canAdjustWallet = useAdminPermission('wallets.adjust');

  // Credit Limit Edit Modal
  const [isCreditModalOpen, setIsCreditModalOpen] = useState(false);
  const [newCreditLimitMajor, setNewCreditLimitMajor] = useState(0);
  const [confirmStep, setConfirmStep] = useState(false);

  // Edit User Modal
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState<UpdateUserPayload>({});

  // Confirmation Modals State
  const [confirmSuspendOpen, setConfirmSuspendOpen] = useState(false);
  const [confirmBillingOpen, setConfirmBillingOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  if (isLoading || !user) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3 text-muted-foreground">
        <div className="h-6 w-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        <span className="text-sm font-medium">Fetching advertiser record…</span>
      </div>
    );
  }

  const handleOpenCreditModal = () => {
    setNewCreditLimitMajor(centsToMajor(user.invoice_credit_limit_cents ?? 0));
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
      { uuid: user.uuid, credit_limit_cents: majorToCents(newCreditLimitMajor) },
      { onSuccess: () => setIsCreditModalOpen(false) },
    );
  };

  const handleOpenEditModal = () => {
    setEditForm({
      name: user.name,
      username: user.username,
      email: user.email,
      phone: user.phone,
      trust_level: user.trust_level,
      company_registration_number: user.company_registration_number,
      company_address: user.company_address,
      tax_id: user.tax_id,
    });
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    updateUser.mutate(
      { uuid: user.uuid, payload: editForm },
      { onSuccess: () => setIsEditModalOpen(false) },
    );
  };

  return (
    <div className="space-y-6 pb-12">
      {/* ── Breadcrumb ── */}
      <Link
        to="/admin/users"
        className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors group"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-muted group-hover:bg-primary/10 group-hover:text-primary transition-colors">
          <ArrowLeft className="h-3.5 w-3.5" />
        </span>
        Back to Advertisers Directory
      </Link>

      {/* ── Hero Profile Card ── */}
      <div className="rounded-2xl bg-card border border-border shadow-card p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary font-extrabold text-2xl shrink-0">
              {user.name ? user.name.slice(0, 2).toUpperCase() : <UserIcon className="h-8 w-8" />}
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold text-foreground tracking-tight">{user.name}</h1>
                <span className="text-sm font-medium text-muted-foreground">@{user.username}</span>
                <Badge variant={!user.is_suspended ? 'success' : 'destructive'} className="capitalize text-xs py-0.5">
                  {!user.is_suspended ? 'Active' : 'Suspended'}
                </Badge>
                {/* <Badge variant={user.billing_mode === 'invoice' ? 'primary' : 'outline'} className="capitalize text-xs py-0.5">
                  {user.billing_mode === 'invoice' ? 'Invoice Mode' : 'Prepaid Wallet'}
                </Badge> */}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span className="font-mono text-foreground font-semibold bg-muted px-2 py-0.5 rounded-md">
                  {user.email}
                </span>
                {user.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5" /> {user.phone}
                  </span>
                )}
                <span>•</span>
                <span className="flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" /> Trust: {user.trust_level}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" /> Member since {formatDateTime(user.created_at)}
                </span>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          {canManage && (
            <div className="flex items-center gap-2 flex-wrap border-t md:border-t-0 pt-4 md:pt-0 border-border shrink-0">
              {/* <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmBillingOpen(true)}
                disabled={updateBillingMode.isPending}
                className="text-xs font-semibold gap-1.5"
              >
                <CreditCard className="h-3.5 w-3.5 text-primary" />
                Switch to {user.billing_mode === 'wallet' ? 'Invoice' : 'Wallet'} Mode
              </Button> */}

              <Button
                variant="outline"
                size="sm"
                onClick={handleOpenEditModal}
                className="text-xs font-semibold gap-1.5"
              >
                <Edit3 className="h-3.5 w-3.5 text-primary" /> Edit User
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmSuspendOpen(true)}
                disabled={suspendUser.isPending || unsuspendUser.isPending}
                className={`text-xs font-semibold gap-1.5 ${
                  !user.is_suspended
                    ? 'border-rose-500/30 text-rose-600 hover:bg-rose-500/8'
                    : 'border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/8'
                }`}
              >
                {!user.is_suspended ? (
                  <>
                    <Ban className="h-3.5 w-3.5 text-rose-500" /> Suspend Account
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Reinstate Account
                  </>
                )}
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmDeleteOpen(true)}
                disabled={deleteUser.isPending}
                className="text-xs font-semibold gap-1.5 border-rose-500/30 text-rose-600 hover:bg-rose-500/8"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete User
              </Button>
            </div>
          )}
        </div>

        {/* Financial Highlights */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-border">
          {/* Wallet Balance Card */}
          <div className="rounded-xl border border-border bg-muted/20 p-4 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Wallet className="h-3.5 w-3.5 text-primary" /> Available Wallet Balance
              </span>
              <span className="text-xl font-bold font-mono text-foreground block">
                {formatNaira(user.wallet?.available_balance_cents)}
              </span>
            </div>
            {user.wallet && (
              <Link to={`/admin/wallets/${user.wallet.uuid}`}>
                <Button variant="outline" size="sm" className="h-8 gap-1 text-xs text-primary font-semibold">
                  Wallet <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            )}
          </div>

          {/* Credit Limit Card */}
          <div className="rounded-xl border border-border bg-muted/20 p-4 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-primary" /> Invoice Credit Limit
              </span>
              <span className="text-xl font-bold font-mono text-foreground block">
                {user.billing_mode === 'invoice' ? formatNaira(user.invoice_credit_limit_cents) : 'N/A (Prepaid)'}
              </span>
            </div>
            {canAdjustWallet && user.billing_mode === 'invoice' && (
              <Button variant="outline" size="sm" onClick={handleOpenCreditModal} className="h-8 gap-1.5 text-xs font-semibold">
                <Edit3 className="h-3.5 w-3.5" /> Edit
              </Button>
            )}
          </div>

          {/* Activity Counts */}
          <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-primary" /> Platform Activity
            </span>
            <div className="flex items-center gap-4 text-xs">
              <div>
                <span className="font-mono font-bold text-base text-foreground block">{user.campaigns_count ?? 0}</span>
                <span className="text-muted-foreground text-[10px]">Campaigns</span>
              </div>
              
            </div>
          </div>
        </div>

        {/* Company & Corporate Registration Details */}
        {(user.company_registration_number || user.company_address || user.tax_id) && (
          <div className="space-y-3 pt-4 border-t border-border">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-primary" /> Corporate & Compliance Credentials
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl border border-border bg-background p-3.5 space-y-1">
                <span className="text-[11px] text-muted-foreground block font-medium">Company Reg No.</span>
                <span className="font-mono text-xs font-semibold text-foreground block">{user.company_registration_number ?? '—'}</span>
              </div>
              <div className="rounded-xl border border-border bg-background p-3.5 space-y-1">
                <span className="text-[11px] text-muted-foreground block font-medium">Tax ID</span>
                <span className="font-mono text-xs font-semibold text-foreground block">{user.tax_id ?? '—'}</span>
              </div>
              <div className="rounded-xl border border-border bg-background p-3.5 space-y-1">
                <span className="text-[11px] text-muted-foreground block font-medium">Address</span>
                <span className="text-xs font-semibold text-foreground block truncate">{user.company_address ?? '—'}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── System Metadata Card ── */}
      <div className="rounded-2xl bg-card border border-border shadow-card p-6 space-y-4">
        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
          <Receipt className="h-4 w-4 text-primary" /> Account Metadata
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { label: 'User UUID', value: user.uuid },
            { label: 'Wallet Identifier', value: user.wallet?.uuid || 'None' },
            { label: 'Account Created', value: formatDateTime(user.created_at) },
          ].map(({ label, value }) => (
            <div key={label} className="rounded-xl border border-border bg-background p-3.5 space-y-1">
              <span className="text-[11px] text-muted-foreground block font-medium">{label}</span>
              <span className="font-mono text-xs font-semibold text-foreground block truncate">{value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Edit User Modal ── */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Edit Advertiser Profile"
        description="Updates the account's identity and company details. Billing mode, credit limit, and suspension are managed separately."
        maxWidth="lg"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4 pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Name</label>
              <input
                type="text"
                value={editForm.name ?? ''}
                onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                required
                className="w-full h-10 rounded-xl border border-border bg-background px-3.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Username</label>
              <div className="relative">
                <AtSign className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <input
                  type="text"
                  value={editForm.username ?? ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, username: e.target.value }))}
                  required
                  className="w-full h-10 rounded-xl border border-border bg-background pl-8 pr-3.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Email</label>
              <input
                type="email"
                value={editForm.email ?? ''}
                onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
                required
                className="w-full h-10 rounded-xl border border-border bg-background px-3.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Phone</label>
              <input
                type="text"
                value={editForm.phone ?? ''}
                onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                className="w-full h-10 rounded-xl border border-border bg-background px-3.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Trust Level</label>
              <input
                type="text"
                value={editForm.trust_level ?? ''}
                onChange={(e) => setEditForm((f) => ({ ...f, trust_level: e.target.value }))}
                className="w-full h-10 rounded-xl border border-border bg-background px-3.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Tax ID</label>
              <input
                type="text"
                value={editForm.tax_id ?? ''}
                onChange={(e) => setEditForm((f) => ({ ...f, tax_id: e.target.value }))}
                className="w-full h-10 rounded-xl border border-border bg-background px-3.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Company Registration No.</label>
              <input
                type="text"
                value={editForm.company_registration_number ?? ''}
                onChange={(e) => setEditForm((f) => ({ ...f, company_registration_number: e.target.value }))}
                className="w-full h-10 rounded-xl border border-border bg-background px-3.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Company Address</label>
              <input
                type="text"
                value={editForm.company_address ?? ''}
                onChange={(e) => setEditForm((f) => ({ ...f, company_address: e.target.value }))}
                className="w-full h-10 rounded-xl border border-border bg-background px-3.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsEditModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={updateUser.isPending} className="font-semibold">
              {updateUser.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── Edit Credit Limit Modal ── */}
      <Modal
        isOpen={isCreditModalOpen}
        onClose={() => setIsCreditModalOpen(false)}
        title="Edit User Credit Limit"
        description="Sensitive Action: Changing an invoice credit limit adjusts backend ledger balances on save."
      >
        <form onSubmit={handleSaveCreditLimit} className="space-y-4 pt-2">
          <div className="rounded-xl border border-amber-500/25 bg-amber-500/8 p-3 flex items-start gap-3 text-xs text-amber-700 dark:text-amber-400">
            <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-amber-500" />
            <div>
              <strong className="block font-semibold">Ledger Impact Notice</strong>
              Updating the credit limit for {user.name} directly overwrites their available balance to match — this
              applies even though the user is billing-mode "{user.billing_mode}".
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
              className="w-full h-10 rounded-xl border border-border bg-background px-3.5 text-sm font-mono font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors"
            />
          </div>

          {confirmStep && (
            <div className="rounded-xl border border-primary/30 bg-primary/8 p-3 text-xs text-primary font-semibold">
              ⚠️ Click "Confirm Ledger Adjustment" below to execute this change.
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsCreditModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant={confirmStep ? 'destructive' : 'default'} size="sm" disabled={updateCreditLimit.isPending} className="font-semibold">
              {updateCreditLimit.isPending ? 'Saving...' : confirmStep ? 'Confirm Ledger Adjustment' : 'Save Credit Limit'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── Confirmation Modal for Suspension ── */}
      <ConfirmModal
        isOpen={confirmSuspendOpen}
        onClose={() => setConfirmSuspendOpen(false)}
        onConfirm={() => (user.is_suspended ? unsuspendUser.mutate(user.uuid) : suspendUser.mutate(user.uuid))}
        title={!user.is_suspended ? `Suspend User: ${user.name}` : `Unsuspend User: ${user.name}`}
        description={
          !user.is_suspended
            ? 'Are you sure you want to suspend this user? New authenticated requests will start failing immediately; already-running campaigns keep running.'
            : 'Are you sure you want to reinstate and unsuspend this user?'
        }
        variant={!user.is_suspended ? 'danger' : 'info'}
        confirmText={!user.is_suspended ? 'Confirm Suspension' : 'Confirm Unsuspension'}
      />

      {/* ── Confirmation Modal for Billing Mode ── */}
      <ConfirmModal
        isOpen={confirmBillingOpen}
        onClose={() => setConfirmBillingOpen(false)}
        onConfirm={() =>
          updateBillingMode.mutate({ uuid: user.uuid, billing_mode: user.billing_mode === 'wallet' ? 'invoice' : 'wallet' })
        }
        title="Switch User Billing Mode"
        description={`Are you sure you want to switch ${user.name} to ${
          user.billing_mode === 'wallet' ? 'Invoice' : 'Wallet'
        } mode?`}
        variant="warning"
        confirmText="Switch Billing Mode"
      />

      {/* ── Confirmation Modal for Delete ── */}
      <ConfirmModal
        isOpen={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={() => deleteUser.mutate(user.uuid, { onSuccess: () => navigate('/admin/users') })}
        title={`Delete User: ${user.name}`}
        description="This soft-deletes the advertiser account. It will no longer be able to sign in, but any active campaigns and its wallet balance are left as-is — cancel campaigns or suspend the account first if you need those frozen too. This can't be undone from the admin console."
        variant="danger"
        confirmText="Delete User"
        isLoading={deleteUser.isPending}
      />
    </div>
  );
}
