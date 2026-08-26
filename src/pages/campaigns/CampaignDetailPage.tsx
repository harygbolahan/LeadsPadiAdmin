import { useState } from 'react';
import { useParams, useLocation, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FileText,
  User,
  Sparkles,
  ShieldAlert,
  Copy,
  Check,
  XCircle,
  Clock,
  Zap,
  Tag,
  AlertTriangle,
  ImageIcon,
  Maximize2,
  Calendar,
  TrendingUp,
  Info,
  Trash2,
} from 'lucide-react';
import {
  useCampaignLookup,
  useApproveCampaign,
  useRejectCampaign,
  useCancelCampaign,
  useDeleteCampaign,
  useReviewAsset,
} from '@/hooks/api/useCampaigns';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/Modal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { formatNaira, formatDateTime } from '@/lib/formatters';
import { ApiError } from '@/lib/apiClient';
import type { Campaign, CampaignAsset, CampaignStatus } from '@/types/admin';

const REJECTION_TEMPLATES = [
  'Creative assets violate advertising quality guidelines.',
  'Target destination link is broken or redirects unexpectedly.',
  'Campaign text contains unverified or misleading claims.',
  'Submitted image resolution is too low or contains illegible text.',
  'Content violates platform terms of service regarding restricted categories.',
];

export function CampaignDetailPage() {
  const { uuid } = useParams<{ uuid: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const stateCampaign = (location.state as { campaign?: Campaign } | null)?.campaign;

  const { data: lookedUpCampaign, isLoading: lookupLoading } = useCampaignLookup(stateCampaign ? undefined : uuid);
  const campaign = stateCampaign ?? lookedUpCampaign;

  const approveCampaign = useApproveCampaign();
  const rejectCampaign = useRejectCampaign();
  const cancelCampaign = useCancelCampaign();
  const deleteCampaign = useDeleteCampaign();
  const reviewAsset = useReviewAsset();
  const canApprove = useAdminPermission('campaigns.approve');

  const [activeTab, setActiveTab] = useState<'overview' | 'assets' | 'timeline'>('overview');
  const [assetFilter, setAssetFilter] = useState<string>('all');
  const [activeLightboxUrl, setActiveLightboxUrl] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectError, setRejectError] = useState('');
  const [selectedAsset, setSelectedAsset] = useState<CampaignAsset | null>(null);
  const [assetRejectionReason, setAssetRejectionReason] = useState('');
  const [assetRejectError, setAssetRejectError] = useState('');
  const [actionError, setActionError] = useState('');

  const handleCopyId = (id: string) => {
    navigator.clipboard.writeText(id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  if (!stateCampaign && lookupLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3 text-muted-foreground">
        <div className="h-6 w-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        <span className="text-sm font-medium">Fetching campaign record…</span>
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4 text-center max-w-sm mx-auto">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-foreground">Campaign Not Found</h2>
          <p className="text-xs text-muted-foreground mt-1">
            UUID <code className="font-mono bg-muted px-1 py-0.5 rounded">{uuid}</code> could not be found.
          </p>
        </div>
        <Link to="/admin/campaigns">
          <Button variant="outline" size="sm" className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Return to Queue
          </Button>
        </Link>
      </div>
    );
  }

  const canBeApproved = campaign.status === 'pending_review';
  const canBeRejected = campaign.status === 'pending_review';
  const canBeCancelled = ['pending_review', 'approved', 'syncing', 'sync_failed', 'active', 'paused'].includes(campaign.status);
  const isTerminalStatus = ['cancelled', 'rejected', 'completed'].includes(campaign.status);

  const handleCampaignRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRejectError('');
    if (rejectionReason.length < 5 || rejectionReason.length > 1000) {
      setRejectError('Rejection reason must be between 5 and 1000 characters.');
      return;
    }
    try {
      await rejectCampaign.mutateAsync({ id: campaign.id, reason: rejectionReason });
      setIsRejectModalOpen(false);
      setRejectionReason('');
    } catch (err) {
      setRejectError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  const handleAssetRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAssetRejectError('');
    if (!selectedAsset) return;
    if (assetRejectionReason.length < 5 || assetRejectionReason.length > 500) {
      setAssetRejectError('Asset rejection reason must be between 5 and 500 characters.');
      return;
    }
    try {
      await reviewAsset.mutateAsync({ assetId: selectedAsset.id, status: 'rejected', rejection_reason: assetRejectionReason });
      setSelectedAsset(null);
      setAssetRejectionReason('');
    } catch (err) {
      setAssetRejectError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  const runAction = async (action: Promise<unknown>) => {
    setActionError('');
    try { await action; }
    catch (err) { setActionError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.'); }
  };

  const assets = campaign.assets ?? [];
  const filteredAssets = assets.filter((a) => assetFilter === 'all' || a.review_status === assetFilter);
  const targetUnits = campaign.target_units || 1;
  const completedUnits = campaign.completed_units || 0;
  const progressPct = Math.min(100, Math.round((completedUnits / targetUnits) * 100));

  const getStatusBadgeVariant = (status: CampaignStatus) => {
    switch (status) {
      case 'approved': case 'active': return 'success';
      case 'pending_review': case 'syncing': return 'warning';
      case 'sync_failed': case 'rejected': return 'destructive';
      default: return 'outline';
    }
  };

  const TABS: Array<{ key: 'overview' | 'assets' | 'timeline'; label: string; icon: typeof FileText; count?: number }> = [
    { key: 'overview', label: 'Overview & Parameters', icon: FileText },
    { key: 'assets', label: 'Creative Assets', icon: ImageIcon, count: assets.length },
    { key: 'timeline', label: 'Audit Timeline', icon: Clock },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* ── Breadcrumb + Action Bar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          to="/admin/campaigns"
          className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors group"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-muted group-hover:bg-primary/10 group-hover:text-primary transition-colors">
            <ArrowLeft className="h-3.5 w-3.5" />
          </span>
          Back to Campaign Queue
        </Link>

        {canApprove && (
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsDeleteModalOpen(true)}
              className="text-xs text-muted-foreground hover:text-rose-600 hover:bg-rose-500/10 gap-1.5"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!canBeCancelled || cancelCampaign.isPending}
              onClick={() => setIsCancelModalOpen(true)}
              className="text-xs text-muted-foreground"
            >
              <XCircle className="h-3.5 w-3.5" /> Cancel
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!canBeRejected}
              onClick={() => setIsRejectModalOpen(true)}
              className="text-xs border-rose-500/30 text-rose-600 hover:bg-rose-500/8 gap-1.5"
            >
              <XCircle className="h-3.5 w-3.5 text-rose-500" /> Reject
            </Button>
            <Button
              size="sm"
              disabled={!canBeApproved || approveCampaign.isPending}
              onClick={() => setIsApproveModalOpen(true)}
              className="text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Approve Campaign
            </Button>
          </div>
        )}
      </div>

      {actionError && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/8 p-4 text-xs font-semibold text-rose-600 dark:text-rose-400">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* ── Campaign Hero Card ── */}
      <div className="rounded-2xl bg-card border border-border shadow-card p-6 space-y-5">
        {/* Title row */}
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="space-y-2 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-xl font-bold text-foreground tracking-tight">{campaign.name}</h1>
              <Badge variant={getStatusBadgeVariant(campaign.status)} className="capitalize gap-1.5 py-1 px-3 text-xs">
                <span className={`h-1.5 w-1.5 rounded-full ${
                  campaign.status === 'pending_review' ? 'bg-amber-500 animate-ping' :
                  campaign.status === 'active' || campaign.status === 'approved' ? 'bg-emerald-500' : 'bg-current'
                }`} />
                {campaign.status.replace(/_/g, ' ')}
              </Badge>
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
              <span>ID:</span>
              <code className="font-mono text-foreground font-semibold bg-muted px-2 py-0.5 rounded-lg">
                {campaign.id}
              </code>
              <button
                onClick={() => handleCopyId(campaign.id)}
                className="p-1 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors"
                title="Copy Campaign ID"
              >
                {copiedId ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
              <span>·</span>
              <Calendar className="h-3.5 w-3.5" />
              <span>Created {formatDateTime(campaign.created_at)}</span>
            </div>
          </div>

          {/* Budget + unit price */}
          <div className="flex items-center gap-6 border-t lg:border-t-0 pt-4 lg:pt-0 border-border shrink-0">
            <div className="text-right space-y-0.5">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Total Budget</p>
              <p className="text-2xl font-bold font-mono text-foreground">{formatNaira(campaign.budget_cents)}</p>
            </div>
            <div className="text-right border-l pl-6 border-border space-y-0.5">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Unit Price</p>
              <p className="text-base font-semibold font-mono text-foreground">
                {formatNaira(campaign.unit_price_cents)}<span className="text-xs text-muted-foreground font-sans"> / unit</span>
              </p>
            </div>
          </div>
        </div>

        {/* Rejection banner */}
        {campaign.rejection_reason && (
          <div className="rounded-xl border border-rose-500/25 bg-rose-500/8 p-4 text-xs text-rose-700 dark:text-rose-400 space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm">
              <AlertTriangle className="h-4 w-4 text-rose-500" />
              Campaign Previously Rejected
            </div>
            <p className="leading-relaxed bg-background/60 p-3 rounded-lg border border-rose-500/20 font-mono text-[11px]">
              "{campaign.rejection_reason}"
            </p>
          </div>
        )}

        {/* Highlight cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { icon: User, label: 'Advertiser', content: (
              <Link to={`/admin/users/${campaign.user_id}`} className="text-xs font-semibold text-primary hover:underline block">
                View Account →
              </Link>
            )},
            { icon: Sparkles, label: 'Campaign Type', content: (
              <span className="text-xs font-semibold text-foreground">{campaign.campaign_type?.display_name || 'Standard'}</span>
            )},
            { icon: Tag, label: 'Target Platform', content: (
              <span className="text-xs font-semibold text-foreground capitalize">{campaign.campaign_type?.platform?.name || 'General'}</span>
            )},
            { icon: TrendingUp, label: 'Units Progress', content: (
              <div className="space-y-1.5">
                <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${progressPct >= 100 ? 'bg-emerald-500' : progressPct > 50 ? 'bg-primary' : 'bg-amber-500'}`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                  <span>{completedUnits.toLocaleString()} done</span>
                  <span className="font-bold text-foreground">{progressPct}%</span>
                </div>
              </div>
            )},
          ].map(({ icon: Icon, label, content }) => (
            <div key={label} className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground font-medium">
                <Icon className="h-3.5 w-3.5 text-primary" />
                {label}
              </div>
              {content}
            </div>
          ))}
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

      {/* ── TAB 1: Overview ── */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          {/* Campaign Fields */}
          <div className="rounded-2xl bg-card border border-border shadow-card p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" /> Submitted Campaign Parameters
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">Form fields provided by advertiser during campaign setup.</p>
            </div>
            {campaign.fields && Object.keys(campaign.fields).length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {Object.entries(campaign.fields).map(([key, value]) => (
                  <div key={key} className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
                      {key.replace(/_/g, ' ')}
                    </span>
                    <div className="font-mono text-xs text-foreground break-all select-all">
                      {typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center border border-dashed border-border rounded-xl">
                <p className="text-xs text-muted-foreground">No custom parameters submitted for this campaign.</p>
              </div>
            )}
          </div>

          {/* System Metadata */}
          <div className="rounded-2xl bg-card border border-border shadow-card p-6 space-y-4">
            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
              <Info className="h-4 w-4 text-primary" /> System Metadata
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { label: 'User Identifier (UUID)', value: campaign.user_id },
                { label: 'Campaign Type ID', value: campaign.campaign_type?.id || 'N/A' },
                { label: 'Last Updated', value: formatDateTime(campaign.updated_at) },
              ].map(({ label, value }) => (
                <div key={label} className="rounded-xl border border-border bg-background p-3.5 space-y-1">
                  <span className="text-[11px] text-muted-foreground block font-medium">{label}</span>
                  <span className="font-mono text-xs font-semibold text-foreground block truncate">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 2: Assets ── */}
      {activeTab === 'assets' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-foreground">Creative Assets Gallery</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Audit media files, creative graphics, and links submitted with this campaign.</p>
            </div>
            <div className="flex items-center gap-1.5">
              {['all', 'pending', 'approved', 'rejected'].map((s) => (
                <button
                  key={s}
                  onClick={() => setAssetFilter(s)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${
                    assetFilter === s
                      ? 'bg-primary text-primary-foreground font-semibold shadow-sm'
                      : 'bg-muted/60 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {filteredAssets.length === 0 ? (
            <div className="p-14 text-center border border-dashed border-border rounded-2xl space-y-2">
              <ImageIcon className="h-8 w-8 text-muted-foreground/40 mx-auto" />
              <p className="text-xs text-muted-foreground font-medium">No assets matching the filter.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredAssets.map((asset) => (
                <div key={asset.id} className="rounded-2xl bg-card border border-border shadow-card p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="truncate">
                      <span className="font-semibold text-xs text-foreground block truncate">{asset.original_name || 'Unnamed Asset'}</span>
                      <span className="text-[10px] text-muted-foreground font-mono">{asset.mime_type || 'Unknown MIME'}</span>
                    </div>
                    <Badge
                      variant={asset.review_status === 'approved' ? 'success' : asset.review_status === 'rejected' ? 'destructive' : asset.review_status === 'not_required' ? 'outline' : 'warning'}
                      className="capitalize text-[11px] shrink-0"
                    >
                      {asset.review_status.replace(/_/g, ' ')}
                    </Badge>
                  </div>

                  <div className="rounded-xl border border-border bg-muted/20 p-3 text-xs space-y-2">
                    {asset.mime_type?.startsWith('image/') || asset.url?.match(/\.(jpg|jpeg|png|webp|gif)/i) ? (
                      <div className="space-y-2">
                        <div className="relative group overflow-hidden rounded-lg border bg-black/5 dark:bg-black/20 aspect-video flex items-center justify-center">
                          <img src={asset.url} alt={asset.original_name} className="h-full w-full object-contain" />
                          <button
                            onClick={() => setActiveLightboxUrl(asset.url)}
                            className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white gap-1 text-xs font-semibold"
                          >
                            <Maximize2 className="h-4 w-4" /> Full View
                          </button>
                        </div>
                        <a href={asset.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-1 text-[11px] font-medium">
                          Open in New Tab <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    ) : (
                      <div className="p-3 rounded-lg border border-border bg-background flex items-center justify-between">
                        <div className="flex items-center gap-2 truncate pr-2">
                          <FileText className="h-4 w-4 text-primary shrink-0" />
                          <span className="font-mono text-xs text-foreground truncate">{asset.url}</span>
                        </div>
                        <a href={asset.url} target="_blank" rel="noopener noreferrer" className="p-1 text-primary hover:bg-primary/10 rounded-lg shrink-0">
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </div>
                    )}
                  </div>

                  {asset.review_status === 'rejected' && (
                    <div className="p-3 rounded-xl border border-rose-500/20 bg-rose-500/5 text-[11px] text-rose-700 dark:text-rose-400 space-y-0.5">
                      <span className="font-bold block">Asset Rejected</span>
                      <p>This asset was rejected during review.</p>
                    </div>
                  )}

                  {canApprove && asset.review_status !== 'not_required' && (
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => { setSelectedAsset(asset); setAssetRejectionReason(''); setAssetRejectError(''); }}
                        className="h-8 text-xs border-rose-500/30 text-rose-600 hover:bg-rose-500/8 gap-1"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </Button>
                      <Button
                        size="sm"
                        disabled={reviewAsset.isPending}
                        onClick={() => reviewAsset.mutate({ assetId: asset.id, status: 'approved' })}
                        className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white gap-1 font-semibold"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── TAB 3: Timeline ── */}
      {activeTab === 'timeline' && (
        <div className="rounded-2xl bg-card border border-border shadow-card p-6 space-y-6">
          <div>
            <h2 className="text-base font-bold text-foreground">Moderation Audit Lifecycle</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Step-by-step progress tracking for this campaign record.</p>
          </div>

          <div className="relative pl-7 space-y-8 before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-0.5 before:bg-border">
            {[
              {
                dot: 'bg-emerald-500',
                icon: CheckCircle2,
                title: 'Campaign Created',
                desc: `Advertiser submitted initial payload. Recorded at ${formatDateTime(campaign.created_at)}.`,
                show: true,
              },
              {
                dot: campaign.status === 'pending_review' ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500',
                icon: Clock,
                title: 'Moderation Queue Entry',
                desc: 'Queued for administrator review and asset validation.',
                show: true,
              },
              {
                dot: campaign.status === 'approved' || campaign.status === 'active' ? 'bg-emerald-500' : campaign.status === 'rejected' ? 'bg-rose-500' : 'bg-muted',
                icon: campaign.status === 'rejected' ? XCircle : CheckCircle2,
                title: 'Admin Approval Decision',
                desc: campaign.status === 'approved' || campaign.status === 'active'
                  ? 'Approved by admin team for platform synchronization.'
                  : campaign.status === 'rejected'
                  ? `Rejected. Reason: ${campaign.rejection_reason || 'See rejection note.'}`
                  : 'Awaiting review decision.',
                show: true,
              },
              {
                dot: campaign.status === 'active' ? 'bg-emerald-500' : campaign.status === 'sync_failed' ? 'bg-rose-500' : 'bg-muted',
                icon: Zap,
                title: 'Target Network Dispatch',
                desc: campaign.status === 'active'
                  ? 'Successfully synced and active across target audience feeds.'
                  : campaign.status === 'sync_failed'
                  ? 'Sync engine failed to dispatch payload to target platform.'
                  : 'Pending platform sync trigger.',
                show: true,
              },
            ].map(({ dot, icon: Icon, title, desc }) => (
              <div key={title} className="relative flex items-start gap-4">
                <div className={`absolute -left-7 top-0 h-5 w-5 rounded-full ${dot} text-white flex items-center justify-center ring-4 ring-card`}>
                  <Icon className="h-3 w-3" />
                </div>
                <div className="space-y-1 pt-0.5">
                  <span className="text-xs font-bold text-foreground block">{title}</span>
                  <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Lightbox Modal ── */}
      {activeLightboxUrl && (
        <Modal isOpen={!!activeLightboxUrl} onClose={() => setActiveLightboxUrl(null)} title="Creative Asset Full View">
          <div className="p-2 space-y-4">
            <img src={activeLightboxUrl} alt="Full Resolution Asset" className="max-h-[70vh] w-full object-contain rounded-xl border bg-black/10" />
            <div className="flex justify-end">
              <Button size="sm" variant="outline" onClick={() => setActiveLightboxUrl(null)}>Close Preview</Button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Approve Modal ── */}
      <ConfirmModal
        isOpen={isApproveModalOpen}
        onClose={() => setIsApproveModalOpen(false)}
        onConfirm={() => runAction(approveCampaign.mutateAsync(campaign.id))}
        title={`Approve: ${campaign.name}`}
        description={`Approve "${campaign.name}"? This authorizes the campaign for sync and activation across target distribution networks.`}
        variant="info"
        confirmText="Approve & Publish Campaign"
      />

      {/* ── Cancel Modal ── */}
      <ConfirmModal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        onConfirm={() => runAction(cancelCampaign.mutateAsync(campaign.id))}
        title={`Cancel: ${campaign.name}`}
        description={`Cancel "${campaign.name}"? Unspent budget will be returned to the advertiser wallet.`}
        variant="danger"
        confirmText="Cancel Campaign"
      />

      {/* ── Delete Modal ── */}
      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={() => deleteCampaign.mutate(campaign.id, { onSuccess: () => navigate('/admin/campaigns') })}
        title={`Delete: ${campaign.name}`}
        description={
          isTerminalStatus
            ? `This will permanently remove "${campaign.name}" from the campaign queue. This can't be undone from the admin console.`
            : `This will cancel "${campaign.name}", refund its unspent budget to the advertiser's wallet, and remove it from the queue. This can't be undone from the admin console.`
        }
        variant="danger"
        confirmText="Delete Campaign"
        isLoading={deleteCampaign.isPending}
      />

      {/* ── Rejection Modal ── */}
      <Modal isOpen={isRejectModalOpen} onClose={() => setIsRejectModalOpen(false)} title="Reject Campaign Submission" description="Provide a clear rejection reason for the advertiser (5–1000 characters).">
        <form onSubmit={handleCampaignRejectSubmit} className="space-y-4 pt-2">
          {rejectError && (
            <div className="rounded-xl border border-rose-500/20 bg-rose-500/8 p-3 text-xs text-rose-600 font-semibold">{rejectError}</div>
          )}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-2">Quick Templates</label>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {REJECTION_TEMPLATES.map((tmpl, idx) => (
                <button key={idx} type="button" onClick={() => setRejectionReason(tmpl)}
                  className="text-[10px] px-2.5 py-1.5 rounded-lg border border-border bg-muted/40 hover:bg-primary/8 hover:border-primary/30 text-muted-foreground hover:text-primary transition-all text-left">
                  {tmpl.slice(0, 40)}…
                </button>
              ))}
            </div>
            <label className="block text-xs font-semibold text-foreground mb-1">Rejection Reason (Mandatory)</label>
            <textarea
              rows={4}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Describe exactly why this campaign is being rejected..."
              required
              className="w-full rounded-xl border border-border bg-background p-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 font-mono"
            />
            <span className="text-[10px] text-muted-foreground block text-right mt-1">{rejectionReason.length} / 1000</span>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsRejectModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="destructive" size="sm" disabled={rejectCampaign.isPending} className="gap-1 font-semibold">
              {rejectCampaign.isPending ? 'Rejecting…' : 'Confirm Rejection'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── Asset Rejection Modal ── */}
      <Modal isOpen={!!selectedAsset} onClose={() => setSelectedAsset(null)} title={`Reject: ${selectedAsset?.original_name || 'Asset'}`} description="Reason required (5–500 characters).">
        <form onSubmit={handleAssetRejectSubmit} className="space-y-4 pt-2">
          {assetRejectError && (
            <div className="rounded-xl border border-rose-500/20 bg-rose-500/8 p-3 text-xs text-rose-600 font-semibold">{assetRejectError}</div>
          )}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">Asset Rejection Reason</label>
            <textarea
              rows={3}
              value={assetRejectionReason}
              onChange={(e) => setAssetRejectionReason(e.target.value)}
              placeholder="Describe the specific issue with this asset..."
              required
              className="w-full rounded-xl border border-border bg-background p-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 font-mono"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" size="sm" onClick={() => setSelectedAsset(null)}>Cancel</Button>
            <Button type="submit" variant="destructive" size="sm" disabled={reviewAsset.isPending} className="font-semibold">
              {reviewAsset.isPending ? 'Rejecting…' : 'Confirm Asset Rejection'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
