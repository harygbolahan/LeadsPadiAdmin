import { useState } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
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
} from 'lucide-react';
import {
  useCampaignLookup,
  useApproveCampaign,
  useRejectCampaign,
  useCancelCampaign,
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

// Quick rejection templates for convenience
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
  const stateCampaign = (location.state as { campaign?: Campaign } | null)?.campaign;

  const { data: lookedUpCampaign, isLoading: lookupLoading } = useCampaignLookup(stateCampaign ? undefined : uuid);
  const campaign = stateCampaign ?? lookedUpCampaign;

  const approveCampaign = useApproveCampaign();
  const rejectCampaign = useRejectCampaign();
  const cancelCampaign = useCancelCampaign();
  const reviewAsset = useReviewAsset();
  const canApprove = useAdminPermission('campaigns.approve');

  // Active detail tab state
  const [activeTab, setActiveTab] = useState<'overview' | 'assets' | 'timeline'>('overview');

  // Asset Filter
  const [assetFilter, setAssetFilter] = useState<string>('all');

  // Image Lightbox Modal State
  const [activeLightboxUrl, setActiveLightboxUrl] = useState<string | null>(null);

  // Copy ID feedback
  const [copiedId, setCopiedId] = useState(false);

  // Confirmation Modals State
  const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);

  // Rejection modal state for campaign
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectError, setRejectError] = useState('');

  // Asset rejection modal state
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
      <div className="flex flex-col items-center justify-center py-20 gap-3 text-muted-foreground">
        <div className="h-6 w-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        <span className="text-sm font-medium">Fetching campaign detail record...</span>
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="space-y-6 max-w-xl mx-auto py-12 text-center">
        <div className="p-4 rounded-full bg-muted/60 text-muted-foreground inline-block">
          <ShieldAlert className="h-10 w-10" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-foreground">Campaign Record Not Found</h2>
          <p className="text-xs text-muted-foreground">
            The requested campaign UUID (<code className="font-mono">{uuid}</code>) could not be located in the current moderation list.
          </p>
        </div>
        <Link to="/admin/campaigns">
          <Button variant="outline" size="sm" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Return to Campaign Moderation Queue
          </Button>
        </Link>
      </div>
    );
  }

  // Lifecycle transition permissions checks
  const canBeApproved = campaign.status === 'pending_review';
  const canBeRejected = campaign.status === 'pending_review';
  const canBeCancelled = ['pending_review', 'approved', 'syncing', 'sync_failed', 'active', 'paused'].includes(
    campaign.status
  );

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
      await reviewAsset.mutateAsync({
        assetId: selectedAsset.id,
        status: 'rejected',
        rejection_reason: assetRejectionReason,
      });
      setSelectedAsset(null);
      setAssetRejectionReason('');
    } catch (err) {
      setAssetRejectError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  const runAction = async (action: Promise<unknown>) => {
    setActionError('');
    try {
      await action;
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  // Asset counts
  const assets = campaign.assets ?? [];
  const filteredAssets = assets.filter((a) => {
    if (assetFilter === 'all') return true;
    return a.review_status === assetFilter;
  });

  const targetUnits = campaign.target_units || 1;
  const completedUnits = campaign.completed_units || 0;
  const progressPct = Math.min(100, Math.round((completedUnits / targetUnits) * 100));

  const getStatusBadgeVariant = (status: CampaignStatus) => {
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
      case 'cancelled':
      case 'paused':
      case 'completed':
      default:
        return 'outline';
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Navigation Breadcrumb & Moderation Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          to="/admin/campaigns"
          className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors group"
        >
          <div className="p-1 rounded-md bg-muted group-hover:bg-primary/10 group-hover:text-primary transition-colors">
            <ArrowLeft className="h-3.5 w-3.5" />
          </div>
          <span>Back to Campaign Moderation Queue</span>
        </Link>

        {/* Lifecycle Action Buttons */}
        {canApprove && (
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              disabled={!canBeCancelled || cancelCampaign.isPending}
              onClick={() => setIsCancelModalOpen(true)}
              className="border-border text-muted-foreground hover:text-foreground text-xs shadow-2xs"
            >
              <XCircle className="h-3.5 w-3.5 text-muted-foreground" />
              Cancel Campaign
            </Button>

            <Button
              variant="outline"
              size="sm"
              disabled={!canBeRejected}
              onClick={() => setIsRejectModalOpen(true)}
              className="border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs shadow-2xs gap-1.5"
            >
              <XCircle className="h-3.5 w-3.5 text-rose-500" />
              Reject Campaign
            </Button>

            <Button
              size="sm"
              disabled={!canBeApproved || approveCampaign.isPending}
              onClick={() => setIsApproveModalOpen(true)}
              className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-2xs"
            >
              <CheckCircle2 className="h-4 w-4" />
              Approve Campaign
            </Button>
          </div>
        )}
      </div>

      {actionError && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Main Campaign Hero Banner Card */}
      <div className="rounded-2xl border bg-card p-6 shadow-2xs space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">{campaign.name}</h1>
              <Badge variant={getStatusBadgeVariant(campaign.status)} className="capitalize py-1 px-3 text-xs gap-1.5">
                <span
                  className={`h-2 w-2 rounded-full ${
                    campaign.status === 'pending_review'
                      ? 'bg-amber-500 animate-ping'
                      : campaign.status === 'active' || campaign.status === 'approved'
                      ? 'bg-emerald-500'
                      : 'bg-current'
                  }`}
                />
                {campaign.status.replace('_', ' ')}
              </Badge>
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
              <span>ID:</span>
              <code className="font-mono text-foreground font-semibold bg-muted px-2 py-0.5 rounded-md">
                {campaign.id}
              </code>
              <button
                onClick={() => handleCopyId(campaign.id)}
                className="p-1 hover:bg-muted rounded-md text-muted-foreground hover:text-foreground transition-colors"
                title="Copy Campaign ID"
              >
                {copiedId ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
              <span>•</span>
              <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Created {formatDateTime(campaign.created_at)}</span>
            </div>
          </div>

          <div className="flex items-center gap-6 border-t lg:border-t-0 pt-4 lg:pt-0 border-border">
            <div className="space-y-1 text-right">
              <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium block">
                Total Budget
              </span>
              <div className="text-2xl font-bold font-mono text-foreground">
                {formatNaira(campaign.budget_cents)}
              </div>
            </div>

            <div className="space-y-1 text-right border-l pl-6 border-border">
              <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium block">
                Unit Pricing
              </span>
              <div className="text-base font-semibold font-mono text-foreground">
                {formatNaira(campaign.unit_price_cents)} <span className="text-xs text-muted-foreground font-sans">/ unit</span>
              </div>
            </div>
          </div>
        </div>

        {/* Rejection Warning Notice Banner */}
        {campaign.rejection_reason && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-700 dark:text-rose-400 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-sm">
              <AlertTriangle className="h-4 w-4 text-rose-500" />
              <span>Campaign Previously Rejected</span>
            </div>
            <p className="leading-relaxed bg-background/50 p-3 rounded-lg border border-rose-500/20 font-mono text-[11px]">
              "{campaign.rejection_reason}"
            </p>
          </div>
        )}

        {/* Operational Highlights Cards Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
          <div className="p-3.5 rounded-xl border bg-muted/30 space-y-1">
            <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
              <User className="h-4 w-4 text-primary" />
              <span>Advertiser Profile</span>
            </div>
            <Link
              to={`/admin/users/${campaign.user_id}`}
              className="text-xs font-semibold text-foreground hover:text-primary transition-colors block truncate"
            >
              View Advertiser Account →
            </Link>
          </div>

          <div className="p-3.5 rounded-xl border bg-muted/30 space-y-1">
            <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
              <Sparkles className="h-4 w-4 text-primary" />
              <span>Campaign Type</span>
            </div>
            <div className="text-xs font-semibold text-foreground truncate">
              {campaign.campaign_type?.display_name || 'Standard'}
            </div>
          </div>

          <div className="p-3.5 rounded-xl border bg-muted/30 space-y-1">
            <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
              <Tag className="h-4 w-4 text-primary" />
              <span>Target Platform</span>
            </div>
            <div className="text-xs font-semibold text-foreground capitalize truncate">
              {campaign.campaign_type?.platform || 'General'}
            </div>
          </div>

          <div className="p-3.5 rounded-xl border bg-muted/30 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground font-medium">
              <span className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" />
                <span>Units Progress</span>
              </span>
              <span className="font-mono font-bold text-foreground">{progressPct}%</span>
            </div>
            <div className="space-y-1">
              <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    progressPct >= 100 ? 'bg-emerald-500' : progressPct > 50 ? 'bg-primary' : 'bg-amber-500'
                  }`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="text-[10px] font-mono text-muted-foreground flex justify-between">
                <span>{completedUnits.toLocaleString()} done</span>
                <span>{targetUnits.toLocaleString()} goal</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs Bar */}
      <div className="border-b flex items-center gap-6 text-sm font-medium">
        <button
          onClick={() => setActiveTab('overview')}
          className={`py-3 border-b-2 transition-all flex items-center gap-2 text-xs ${
            activeTab === 'overview'
              ? 'border-primary text-primary font-bold'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <FileText className="h-4 w-4" />
          <span>Overview & Parameters</span>
        </button>

        <button
          onClick={() => setActiveTab('assets')}
          className={`py-3 border-b-2 transition-all flex items-center gap-2 text-xs ${
            activeTab === 'assets'
              ? 'border-primary text-primary font-bold'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <ImageIcon className="h-4 w-4" />
          <span>Creative Assets Review</span>
          <Badge variant="outline" className="ml-1 text-[10px] py-0 px-1.5 font-mono">
            {assets.length}
          </Badge>
        </button>

        <button
          onClick={() => setActiveTab('timeline')}
          className={`py-3 border-b-2 transition-all flex items-center gap-2 text-xs ${
            activeTab === 'timeline'
              ? 'border-primary text-primary font-bold'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Clock className="h-4 w-4" />
          <span>Moderation Audit Timeline</span>
        </button>
      </div>

      {/* TAB 1: Overview & Parameters */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Submitted Dynamic Campaign Fields Card */}
          <div className="rounded-2xl border bg-card p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />
                  Submitted Campaign Parameters
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Form fields provided by advertiser during campaign setup.
                </p>
              </div>
            </div>

            {campaign.fields && Object.keys(campaign.fields).length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {Object.entries(campaign.fields).map(([key, value]) => (
                  <div key={key} className="rounded-xl border bg-muted/20 p-3.5 space-y-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
                      {key.replace(/_/g, ' ')}
                    </span>
                    <div className="font-mono text-xs text-foreground font-medium break-all select-all">
                      {typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
                No custom dynamic parameters submitted for this campaign.
              </div>
            )}
          </div>

          {/* Core System Properties Card */}
          <div className="rounded-2xl border bg-card p-6 shadow-2xs space-y-4">
            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
              <Info className="h-4 w-4 text-primary" />
              System Systemic Metadata
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-3 rounded-xl border bg-background space-y-1">
                <span className="text-[11px] text-muted-foreground block font-medium">User Identifier (UUID)</span>
                <span className="font-mono font-semibold text-foreground block truncate">{campaign.user_id}</span>
              </div>

              <div className="p-3 rounded-xl border bg-background space-y-1">
                <span className="text-[11px] text-muted-foreground block font-medium">Campaign Type ID</span>
                <span className="font-mono font-semibold text-foreground block truncate">{campaign.campaign_type?.id || 'N/A'}</span>
              </div>

              <div className="p-3 rounded-xl border bg-background space-y-1">
                <span className="text-[11px] text-muted-foreground block font-medium">Last Record Sync Update</span>
                <span className="font-semibold text-foreground block">{formatDateTime(campaign.updated_at)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Creative Assets Review Gallery */}
      {activeTab === 'assets' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-foreground">Creative Assets Gallery</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Audit media files, creative graphics, and links submitted with this campaign.
              </p>
            </div>

            {/* Asset Status Filter Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {['all', 'pending', 'approved', 'rejected'].map((status) => (
                <button
                  key={status}
                  onClick={() => setAssetFilter(status)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-all ${
                    assetFilter === status
                      ? 'bg-primary text-primary-foreground font-semibold shadow-2xs'
                      : 'bg-muted/60 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {filteredAssets.length === 0 ? (
            <div className="p-12 text-center border border-dashed rounded-2xl space-y-2">
              <ImageIcon className="h-8 w-8 text-muted-foreground mx-auto" />
              <p className="text-xs text-muted-foreground font-medium">No assets matching the filter criteria.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredAssets.map((asset) => (
                <div key={asset.id} className="rounded-2xl border bg-card p-5 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="truncate">
                      <span className="font-semibold text-xs text-foreground block truncate">
                        {asset.original_name || 'Unnamed Asset'}
                      </span>
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {asset.mime_type || 'Unknown MIME'}
                      </span>
                    </div>

                    <Badge
                      variant={
                        asset.review_status === 'approved'
                          ? 'success'
                          : asset.review_status === 'rejected'
                          ? 'destructive'
                          : asset.review_status === 'not_required'
                          ? 'outline'
                          : 'warning'
                      }
                      className="capitalize text-[11px] shrink-0"
                    >
                      {asset.review_status.replace('_', ' ')}
                    </Badge>
                  </div>

                  {/* Asset Display Box */}
                  <div className="rounded-xl border bg-muted/30 p-3 text-xs space-y-2">
                    {asset.mime_type?.startsWith('image/') || asset.url?.match(/\.(jpg|jpeg|png|webp|gif)/i) ? (
                      <div className="space-y-2">
                        <div className="relative group overflow-hidden rounded-lg border bg-black/5 dark:bg-black/20 aspect-video flex items-center justify-center">
                          <img
                            src={asset.url}
                            alt={asset.original_name}
                            className="h-full w-full object-contain"
                          />
                          <button
                            onClick={() => setActiveLightboxUrl(asset.url)}
                            className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white gap-1 text-xs font-semibold backdrop-blur-xs"
                          >
                            <Maximize2 className="h-4 w-4" /> Full View
                          </button>
                        </div>

                        <div className="flex items-center justify-between text-[11px]">
                          <a
                            href={asset.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline inline-flex items-center gap-1 font-medium"
                          >
                            Open Link in New Tab <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2 py-2">
                        <div className="p-3 rounded-lg border bg-background flex items-center justify-between">
                          <div className="flex items-center gap-2 truncate pr-2">
                            <FileText className="h-4 w-4 text-primary shrink-0" />
                            <span className="font-mono text-xs text-foreground truncate">{asset.url}</span>
                          </div>
                          <a
                            href={asset.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1 text-primary hover:bg-primary/10 rounded-md shrink-0"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Asset Rejection Status if rejected */}
                  {asset.review_status === 'rejected' && (
                    <div className="p-3 rounded-xl border border-rose-500/20 bg-rose-500/5 text-[11px] text-rose-700 dark:text-rose-400 space-y-0.5">
                      <span className="font-bold block">Asset Moderation Status:</span>
                      <p>Asset rejected during review.</p>
                    </div>
                  )}

                  {/* Per-Asset Action Buttons */}
                  {canApprove && asset.review_status !== 'not_required' && (
                    <div className="flex items-center justify-end gap-2 pt-2 border-t">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedAsset(asset);
                          setAssetRejectionReason('');
                          setAssetRejectError('');
                        }}
                        className="h-8 text-xs border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 gap-1"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject Asset
                      </Button>
                      <Button
                        size="sm"
                        disabled={reviewAsset.isPending}
                        onClick={() => reviewAsset.mutate({ assetId: asset.id, status: 'approved' })}
                        className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white gap-1 font-semibold"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve Asset
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Moderation Audit Timeline */}
      {activeTab === 'timeline' && (
        <div className="rounded-2xl border bg-card p-6 shadow-2xs space-y-6">
          <div>
            <h2 className="text-base font-bold text-foreground">Moderation Audit Lifecycle</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Step-by-step progress tracking for this campaign record.
            </p>
          </div>

          <div className="relative pl-6 space-y-8 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-muted">
            {/* Step 1: Created */}
            <div className="relative flex items-start gap-4">
              <div className="absolute -left-6 top-0 h-5 w-5 rounded-full bg-emerald-500 text-white flex items-center justify-center ring-4 ring-card">
                <CheckCircle2 className="h-3.5 w-3.5" />
              </div>
              <div className="space-y-1">
                <span className="text-xs font-bold text-foreground block">Campaign Created</span>
                <p className="text-xs text-muted-foreground">
                  Advertiser submitted initial payload. Recorded at {formatDateTime(campaign.created_at)}.
                </p>
              </div>
            </div>

            {/* Step 2: Pending Moderation */}
            <div className="relative flex items-start gap-4">
              <div
                className={`absolute -left-6 top-0 h-5 w-5 rounded-full text-white flex items-center justify-center ring-4 ring-card ${
                  campaign.status === 'pending_review'
                    ? 'bg-amber-500 animate-pulse'
                    : 'bg-emerald-500'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
              </div>
              <div className="space-y-1">
                <span className="text-xs font-bold text-foreground block">Moderation Queue Entry</span>
                <p className="text-xs text-muted-foreground">
                  Queued for administrator review and asset validation.
                </p>
              </div>
            </div>

            {/* Step 3: Decision Stage */}
            <div className="relative flex items-start gap-4">
              <div
                className={`absolute -left-6 top-0 h-5 w-5 rounded-full text-white flex items-center justify-center ring-4 ring-card ${
                  campaign.status === 'approved' || campaign.status === 'active'
                    ? 'bg-emerald-500'
                    : campaign.status === 'rejected'
                    ? 'bg-rose-500'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {campaign.status === 'rejected' ? (
                  <XCircle className="h-3.5 w-3.5" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
              </div>
              <div className="space-y-1">
                <span className="text-xs font-bold text-foreground block">Admin Approval Decision</span>
                <p className="text-xs text-muted-foreground">
                  {campaign.status === 'approved' || campaign.status === 'active'
                    ? 'Approved by admin team for platform synchronization.'
                    : campaign.status === 'rejected'
                    ? `Rejected. Reason: ${campaign.rejection_reason || 'See rejection note.'}`
                    : 'Awaiting review decision.'}
                </p>
              </div>
            </div>

            {/* Step 4: Engine Sync */}
            <div className="relative flex items-start gap-4">
              <div
                className={`absolute -left-6 top-0 h-5 w-5 rounded-full text-white flex items-center justify-center ring-4 ring-card ${
                  campaign.status === 'active'
                    ? 'bg-emerald-500'
                    : campaign.status === 'sync_failed'
                    ? 'bg-rose-500'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                <Zap className="h-3.5 w-3.5" />
              </div>
              <div className="space-y-1">
                <span className="text-xs font-bold text-foreground block">Target Network Dispatch</span>
                <p className="text-xs text-muted-foreground">
                  {campaign.status === 'active'
                    ? 'Successfully synced and active across target audience feeds.'
                    : campaign.status === 'sync_failed'
                    ? 'Sync engine failed to dispatch payload to target platform.'
                    : 'Pending platform sync trigger.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Image Lightbox Modal */}
      {activeLightboxUrl && (
        <Modal
          isOpen={!!activeLightboxUrl}
          onClose={() => setActiveLightboxUrl(null)}
          title="Creative Asset Full View"
        >
          <div className="p-2 space-y-4">
            <img
              src={activeLightboxUrl}
              alt="Full Resolution Asset"
              className="max-h-[70vh] w-full object-contain rounded-xl border bg-black/10"
            />
            <div className="flex justify-end">
              <Button size="sm" variant="outline" onClick={() => setActiveLightboxUrl(null)}>
                Close Preview
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Approve Confirmation Modal */}
      <ConfirmModal
        isOpen={isApproveModalOpen}
        onClose={() => setIsApproveModalOpen(false)}
        onConfirm={() => runAction(approveCampaign.mutateAsync(campaign.id))}
        title={`Approve Campaign: ${campaign.name}`}
        description={`Are you sure you want to approve "${campaign.name}"? This authorizes the campaign for sync and activation across target distribution networks.`}
        variant="info"
        confirmText="Approve & Publish Campaign"
      />

      {/* Cancel Confirmation Modal */}
      <ConfirmModal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        onConfirm={() => runAction(cancelCampaign.mutateAsync(campaign.id))}
        title={`Cancel Campaign: ${campaign.name}`}
        description={`Are you sure you want to cancel "${campaign.name}"? Unspent budget will be returned to the advertiser wallet.`}
        variant="danger"
        confirmText="Cancel Campaign"
      />

      {/* Campaign Rejection Modal */}
      <Modal
        isOpen={isRejectModalOpen}
        onClose={() => setIsRejectModalOpen(false)}
        title="Reject Campaign Submission"
        description="Provide a clear rejection reason for the advertiser (5–1000 characters)."
      >
        <form onSubmit={handleCampaignRejectSubmit} className="space-y-4 pt-2">
          {rejectError && (
            <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-600 font-semibold">
              {rejectError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1.5">
              Quick Selection Reason Templates:
            </label>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {REJECTION_TEMPLATES.map((tmpl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setRejectionReason(tmpl)}
                  className="text-[10px] px-2 py-1 rounded-md border bg-muted/40 hover:bg-primary/10 hover:border-primary/40 text-muted-foreground hover:text-primary transition-all text-left"
                >
                  + {tmpl.slice(0, 35)}...
                </button>
              ))}
            </div>

            <label className="block text-xs font-semibold text-foreground mb-1">
              Rejection Reason Details (Mandatory)
            </label>
            <textarea
              rows={4}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Creative asset text contains unverified promotional claims violating ad guidelines..."
              required
              className="w-full rounded-xl border bg-background p-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary shadow-2xs font-mono"
            />
            <span className="text-[10px] text-muted-foreground block text-right mt-1">
              {rejectionReason.length} / 1000 characters
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsRejectModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="destructive"
              size="sm"
              disabled={rejectCampaign.isPending}
              className="gap-1 font-semibold"
            >
              {rejectCampaign.isPending ? 'Rejecting...' : 'Confirm Campaign Rejection'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Asset Rejection Modal */}
      <Modal
        isOpen={!!selectedAsset}
        onClose={() => setSelectedAsset(null)}
        title={`Reject Asset: ${selectedAsset?.original_name || 'Selected Asset'}`}
        description="Reason required (5–500 characters)."
      >
        <form onSubmit={handleAssetRejectSubmit} className="space-y-4 pt-2">
          {assetRejectError && (
            <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-600 font-semibold">
              {assetRejectError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Asset Rejection Reason
            </label>
            <textarea
              rows={3}
              value={assetRejectionReason}
              onChange={(e) => setAssetRejectionReason(e.target.value)}
              placeholder="Describe specific issue with this asset..."
              required
              className="w-full rounded-xl border bg-background p-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary font-mono shadow-2xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t">
            <Button type="button" variant="outline" size="sm" onClick={() => setSelectedAsset(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="destructive"
              size="sm"
              disabled={reviewAsset.isPending}
              className="font-semibold"
            >
              {reviewAsset.isPending ? 'Rejecting...' : 'Confirm Asset Rejection'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
