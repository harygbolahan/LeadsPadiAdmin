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
  FileText,
  Calendar,
  Layers,
  Receipt,
  ChevronRight,
  Trash2,
  AtSign,
  Phone,
  Mail,
  ShieldCheck,
  CreditCard,
  Megaphone,
  Copy,
  Check,
  Clock,
  Snowflake,
  Info,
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
import { useCampaignsList } from '@/hooks/api/useCampaigns';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/Modal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import type { CampaignStatus } from '@/types/admin';
import { formatNaira, formatDateTime, formatDate, centsToMajor, majorToCents } from '@/lib/formatters';

type TabKey = 'overview' | 'campaigns' | 'metadata';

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

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [copiedUuid, setCopiedUuid] = useState(false);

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

  const { data: campaignsData, isLoading: campaignsLoading } = useCampaignsList({
    user_id: user?.id,
    sort: 'created_at',
    direction: 'desc',
    per_page: 5,
  });
  const recentCampaigns = campaignsData?.data ?? [];

  if (isLoading || !user) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3 text-muted-foreground">
        <div className="h-6 w-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        <span className="text-sm font-medium">Fetching advertiser record…</span>
      </div>
    );
  }

  const handleCopyUuid = () => {
    navigator.clipboard.writeText(user.uuid);
    setCopiedUuid(true);
    setTimeout(() => setCopiedUuid(false), 2000);
  };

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

  const getCampaignStatusBadgeVariant = (status: CampaignStatus) => {
    switch (status) {
      case 'approved':
      case 'active':
        return 'success';
      case 'pending_review':
      case 'syncing':
        return 'warning';
      case 'sync_failed':
      case 'rejected':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  const TABS: Array<{ key: TabKey; label: string; icon: typeof FileText; count?: number }> = [
    { key: 'overview', label: 'Overview', icon: Info },
    { key: 'campaigns', label: 'Campaigns', icon: Megaphone, count: user.campaigns_count ?? 0 },
    { key: 'metadata', label: 'Metadata', icon: Receipt },
  ];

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

      {/* ── Identity Header ── */}
      <div className="rounded-2xl bg-card border border-border shadow-card p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary font-extrabold text-2xl shrink-0">
              {user.name ? user.name.slice(0, 2).toUpperCase() : <UserIcon className="h-8 w-8" />}
            </div>
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold text-foreground tracking-tight truncate">{user.name}</h1>
                <span className="text-sm font-medium text-muted-foreground shrink-0">@{user.username}</span>
                <Badge variant={!user.is_suspended ? 'success' : 'destructive'} className="capitalize text-xs py-0.5 shrink-0">
                  {!user.is_suspended ? 'Active' : 'Suspended'}
                </Badge>
                <Badge variant="outline" className="capitalize text-xs py-0.5 shrink-0">
                  <ShieldCheck className="h-3 w-3 mr-1" /> {user.trust_level}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span className="flex items-center gap-1 font-mono text-foreground font-semibold bg-muted px-2 py-0.5 rounded-md">
                  <Mail className="h-3 w-3" /> {user.email}
                </span>
                {user.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5" /> {user.phone}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" /> Member since {formatDateTime(user.created_at)}
                </span>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          {canManage && (
            <div className="flex items-center gap-2 flex-wrap border-t lg:border-t-0 pt-4 lg:pt-0 border-border shrink-0">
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
                    <Ban className="h-3.5 w-3.5 text-rose-500" /> Suspend
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Reinstate
                  </>
                )}
              </Button>

              <div className="h-6 w-px bg-border mx-0.5" />

              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setConfirmDeleteOpen(true)}
                disabled={deleteUser.isPending}
                className="text-muted-foreground hover:text-rose-600 hover:bg-rose-500/10"
                aria-label="Delete user"
                title="Delete User"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* ── KPI Stat Tiles ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-card border border-border shadow-card p-5 flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Wallet Balance</p>
            <p className="text-xl font-extrabold font-mono text-foreground mt-1 truncate">
              {formatNaira(user.wallet?.available_balance_cents)}
            </p>
            {user.wallet ? (
              <Link
                to={`/admin/wallets/${user.wallet.uuid}`}
                className="text-[11px] font-semibold text-primary hover:underline inline-flex items-center gap-0.5 mt-0.5"
              >
                View wallet <ChevronRight className="h-3 w-3" />
              </Link>
            ) : (
              <p className="text-[11px] text-muted-foreground mt-0.5">No wallet provisioned</p>
            )}
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 shrink-0">
            <Wallet className="h-5 w-5" />
          </span>
        </div>

        <div className="rounded-2xl bg-card border border-border shadow-card p-5 flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Billing Mode</p>
            <p className="text-xl font-extrabold text-foreground mt-1 capitalize truncate">{user.billing_mode}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {user.billing_mode === 'invoice' ? formatNaira(user.invoice_credit_limit_cents) + ' credit limit' : 'Prepaid wallet'}
            </p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
            <CreditCard className="h-5 w-5" />
          </span>
        </div>

        <div className="rounded-2xl bg-card border border-border shadow-card p-5 flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Active Campaigns</p>
            <p className="text-xl font-extrabold text-foreground mt-1">{user.campaigns_count ?? 0}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">Currently running</p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-muted-foreground shrink-0">
            <Layers className="h-5 w-5" />
          </span>
        </div>

        <div className="rounded-2xl bg-card border border-border shadow-card p-5 flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Issued Invoices</p>
            <p className="text-xl font-extrabold text-foreground mt-1">{user.invoices_count ?? 0}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">Awaiting settlement</p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 shrink-0">
            <FileText className="h-5 w-5" />
          </span>
        </div>
      </div>

      {/* ── Tab Bar ── */}
      <div className="flex items-center gap-1 border-b border-border overflow-x-auto">
        {TABS.map(({ key, label, icon: Icon, count }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-4 py-3 text-xs font-medium border-b-2 transition-all whitespace-nowrap ${
              activeTab === key
                ? 'border-primary text-primary font-bold'
                : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
            {typeof count === 'number' && (
              <Badge variant="outline" className="text-[10px] py-0 px-1.5 font-mono">{count}</Badge>
            )}
          </button>
        ))}
      </div>

      {/* ── TAB: Overview ── */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          <div className="rounded-2xl bg-card border border-border shadow-card p-6 space-y-4">
            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
              <UserIcon className="h-4 w-4 text-primary" /> Contact & Account
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[
                { icon: AtSign, label: 'Username', value: `@${user.username}` },
                { icon: Mail, label: 'Email', value: user.email },
                { icon: Phone, label: 'Phone', value: user.phone ?? '—' },
                { icon: ShieldCheck, label: 'Trust Level', value: user.trust_level },
                { icon: Clock, label: 'Last Login', value: formatDateTime(user.last_login_at) ?? 'Never logged in' },
                { icon: CheckCircle2, label: 'Email Verified', value: user.email_verified_at ? formatDateTime(user.email_verified_at) : 'Not verified' },
                { icon: FileText, label: 'Currency', value: user.currency_code },
                { icon: Calendar, label: 'Account Created', value: formatDateTime(user.created_at) },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-1">
                  <span className="text-[11px] text-muted-foreground font-medium flex items-center gap-1.5">
                    <Icon className="h-3.5 w-3.5 text-primary" /> {label}
                  </span>
                  <span className="text-xs font-semibold text-foreground block truncate">{value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-card border border-border shadow-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                <Wallet className="h-4 w-4 text-primary" /> Wallet & Billing
              </h2>
              {canAdjustWallet && user.billing_mode === 'invoice' && (
                <Button variant="outline" size="sm" onClick={handleOpenCreditModal} className="h-8 gap-1.5 text-xs font-semibold">
                  <Edit3 className="h-3.5 w-3.5" /> Edit Credit Limit
                </Button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-1">
                <span className="text-[11px] text-muted-foreground block font-medium">Available Balance</span>
                <span className="font-mono text-sm font-bold text-foreground block">{formatNaira(user.wallet?.available_balance_cents)}</span>
              </div>
              <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-1">
                <span className="text-[11px] text-muted-foreground block font-medium">Reserved Balance</span>
                <span className="font-mono text-sm font-bold text-foreground block">{formatNaira(user.wallet?.reserved_balance_cents)}</span>
              </div>
              <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-1">
                <span className="text-[11px] text-muted-foreground block font-medium">Lifetime Funded</span>
                <span className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400 block">{formatNaira(user.wallet?.lifetime_funded_cents)}</span>
              </div>
              <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-1">
                <span className="text-[11px] text-muted-foreground block font-medium">Lifetime Spent</span>
                <span className="font-mono text-sm font-bold text-foreground block">{formatNaira(user.wallet?.lifetime_spent_cents)}</span>
              </div>
            </div>
            {user.wallet?.is_frozen && (
              <div className="flex items-center gap-2 rounded-xl border border-sky-500/25 bg-sky-500/8 p-3 text-xs font-semibold text-sky-700 dark:text-sky-400">
                <Snowflake className="h-4 w-4 shrink-0" /> This wallet is currently frozen — spend and withdrawals are blocked.
              </div>
            )}
            {user.billing_mode === 'invoice' && (
              <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-1 max-w-xs">
                <span className="text-[11px] text-muted-foreground block font-medium">Invoice Credit Limit</span>
                <span className="font-mono text-sm font-bold text-foreground block">{formatNaira(user.invoice_credit_limit_cents)}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── TAB: Campaigns ── */}
      {activeTab === 'campaigns' && (
        <div className="rounded-2xl bg-card border border-border shadow-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-primary" /> Recent Campaigns
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">The 5 most recently created campaigns from this advertiser.</p>
            </div>
            <Link to="/admin/campaigns" className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-0.5">
              Open Campaign Queue <ChevronRight className="h-3 w-3" />
            </Link>
          </div>

          {campaignsLoading ? (
            <div className="py-12 flex flex-col items-center gap-2 text-muted-foreground">
              <div className="h-5 w-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              <span className="text-xs">Loading campaigns…</span>
            </div>
          ) : recentCampaigns.length === 0 ? (
            <div className="p-8 text-center border border-dashed border-border rounded-xl">
              <p className="text-xs text-muted-foreground">This advertiser hasn't created any campaigns yet.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {recentCampaigns.map((c) => {
                const target = c.target_units || 1;
                const completed = c.completed_units || 0;
                const pct = Math.min(100, Math.round((completed / target) * 100));
                return (
                  <Link
                    key={c.id}
                    to={`/admin/campaigns/${c.id}`}
                    state={{ campaign: c }}
                    className="flex items-center gap-4 rounded-xl border border-border bg-muted/20 p-3.5 hover:border-primary/30 hover:bg-muted/40 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="text-xs font-semibold text-foreground block truncate">{c.name}</span>
                      <span className="text-[11px] text-muted-foreground block truncate">
                        {c.campaign_type?.display_name || 'Standard'} · {formatDate(c.created_at)}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-bold text-foreground shrink-0">{formatNaira(c.budget_cents)}</span>
                    <span className="text-[10px] font-mono text-muted-foreground shrink-0 w-10 text-right">{pct}%</span>
                    <Badge variant={getCampaignStatusBadgeVariant(c.status)} className="capitalize text-[10px] shrink-0">
                      {c.status.replace(/_/g, ' ')}
                    </Badge>
                    <ChevronRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── TAB: Metadata ── */}
      {activeTab === 'metadata' && (
        <div className="rounded-2xl bg-card border border-border shadow-card p-6 space-y-4">
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <Receipt className="h-4 w-4 text-primary" /> System Metadata
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-border bg-background p-3.5 space-y-1">
              <span className="text-[11px] text-muted-foreground block font-medium">User UUID</span>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-xs font-semibold text-foreground truncate">{user.uuid}</span>
                <button
                  onClick={handleCopyUuid}
                  className="p-1 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors shrink-0"
                  title="Copy UUID"
                >
                  {copiedUuid ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                </button>
              </div>
            </div>
            {[
              { label: 'Wallet Identifier', value: user.wallet?.uuid || 'None' },
              { label: 'Account Created', value: formatDateTime(user.created_at) },
              { label: 'Last Updated', value: formatDateTime(user.updated_at) },
              { label: 'Currency Code', value: user.currency_code },
              { label: 'Billing Mode', value: user.billing_mode },
            ].map(({ label, value }) => (
              <div key={label} className="rounded-xl border border-border bg-background p-3.5 space-y-1">
                <span className="text-[11px] text-muted-foreground block font-medium">{label}</span>
                <span className="font-mono text-xs font-semibold text-foreground block truncate capitalize">{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Edit User Modal ── */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Edit Advertiser Profile"
        description="Updates the account's identity details. Billing mode, credit limit, and suspension are managed separately."
        maxWidth="lg"
      >
        <form onSubmit={handleSaveEdit} className="space-y-5 pt-2">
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
