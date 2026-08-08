import { useState } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FileText,
  Building2,
  Sparkles,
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
import { formatNaira, formatDateTime } from '@/lib/formatters';
import { ApiError } from '@/lib/apiClient';
import type { Campaign, CampaignAsset } from '@/types/admin';

export function CampaignDetailPage() {
  const { uuid } = useParams<{ uuid: string }>();
  const location = useLocation();
  const stateCampaign = (location.state as { campaign?: Campaign } | null)?.campaign;

  // GET /admin/campaigns/{campaign} 500s unconditionally server-side (missing
  // `syncs()` relation) — the campaign passed via router state from the list/
  // dashboard is used directly; the lookup query only runs as a fallback for a
  // direct URL visit (e.g. page refresh), scanning a large page of the list.
  const { data: lookedUpCampaign, isLoading: lookupLoading } = useCampaignLookup(stateCampaign ? undefined : uuid);
  const campaign = stateCampaign ?? lookedUpCampaign;

  const approveCampaign = useApproveCampaign();
  const rejectCampaign = useRejectCampaign();
  const cancelCampaign = useCancelCampaign();
  const reviewAsset = useReviewAsset();
  const canApprove = useAdminPermission('campaigns.approve');

  // Rejection modal state for campaign
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectError, setRejectError] = useState('');

  // Asset rejection modal state
  const [selectedAsset, setSelectedAsset] = useState<CampaignAsset | null>(null);
  const [assetRejectionReason, setAssetRejectionReason] = useState('');
  const [assetRejectError, setAssetRejectError] = useState('');

  const [actionError, setActionError] = useState('');

  if (!stateCampaign && lookupLoading) {
    return <div className="text-center py-16 text-sm text-muted-foreground">Loading campaign...</div>;
  }

  if (!campaign) {
    return (
      <div className="space-y-4">
        <Link to="/admin/campaigns" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-medium">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Moderation Queue
        </Link>
        <div className="text-center py-16 text-sm text-muted-foreground">
          Couldn't find this campaign. It may be further back than the first 100 results — go back to the queue and
          open it from there instead of a direct link.
        </div>
      </div>
    );
  }

  // Valid lifecycle transition checks
  const canBeApproved = campaign.status === 'pending_review';
  const canBeRejected = campaign.status === 'pending_review';
  const canBeCancelled = ['pending_review', 'approved', 'syncing', 'sync_failed', 'active', 'paused'].includes(campaign.status);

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
    try {
      await action;
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Back link & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          to="/admin/campaigns"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-medium"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Moderation Queue
        </Link>

        {/* Lifecycle Action Buttons */}
        {canApprove && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!canBeCancelled || cancelCampaign.isPending}
              onClick={() => runAction(cancelCampaign.mutateAsync(campaign.id))}
              className="border-border text-muted-foreground hover:text-foreground"
            >
              Cancel Campaign
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!canBeRejected}
              onClick={() => setIsRejectModalOpen(true)}
              className="border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
            >
              Reject Campaign
            </Button>
            <Button
              size="sm"
              disabled={!canBeApproved || approveCampaign.isPending}
              onClick={() => runAction(approveCampaign.mutateAsync(campaign.id))}
              className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <CheckCircle2 className="h-4 w-4" />
              Approve Campaign
            </Button>
          </div>
        )}
      </div>

      {actionError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs font-semibold text-rose-600 dark:text-rose-400">
          {actionError}
        </div>
      )}

      {/* Main Campaign Header */}
      <div className="rounded-2xl border bg-card p-6 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold text-foreground">{campaign.name}</h1>
              <Badge
                variant={
                  campaign.status === 'approved' || campaign.status === 'active'
                    ? 'success'
                    : campaign.status === 'pending_review'
                    ? 'warning'
                    : campaign.status === 'rejected' || campaign.status === 'sync_failed'
                    ? 'destructive'
                    : 'outline'
                }
              >
                {campaign.status.replace('_', ' ')}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              UUID: <code className="font-mono">{campaign.id}</code> • Created {formatDateTime(campaign.created_at)}
            </p>
          </div>

          <div className="flex items-center gap-4 border-t md:border-t-0 pt-4 md:pt-0">
            <div className="text-right">
              <span className="text-[11px] uppercase tracking-wider text-muted-foreground block">
                Total Budget
              </span>
              <span className="text-lg font-bold font-mono text-foreground">
                {formatNaira(campaign.budget_cents)}
              </span>
            </div>
            <div className="text-right border-l pl-4">
              <span className="text-[11px] uppercase tracking-wider text-muted-foreground block">
                Unit Pricing
              </span>
              <span className="text-sm font-semibold font-mono text-foreground">
                {formatNaira(campaign.unit_price_cents)} / unit
              </span>
            </div>
          </div>
        </div>

        {campaign.rejection_reason && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-600 dark:text-rose-400 space-y-1">
            <span className="font-bold block">Rejection Reason:</span>
            <p>{campaign.rejection_reason}</p>
          </div>
        )}

        {/* Metadata Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t text-xs">
          <div className="flex items-center gap-3">
            <Building2 className="h-4 w-4 text-primary" />
            <div>
              <span className="text-muted-foreground block text-[11px]">Organization</span>
              <Link to={`/admin/organizations/${campaign.organization_id}`} className="font-semibold text-foreground hover:text-primary">
                View Organization →
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Sparkles className="h-4 w-4 text-primary" />
            <div>
              <span className="text-muted-foreground block text-[11px]">Campaign Type</span>
              <span className="font-semibold text-foreground">{campaign.campaign_type?.display_name}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <FileText className="h-4 w-4 text-primary" />
            <div>
              <span className="text-muted-foreground block text-[11px]">Target Platform</span>
              <span className="font-semibold text-foreground">{campaign.campaign_type?.platform}</span>
            </div>
          </div>
        </div>

        {/* Dynamic Fields */}
        {campaign.fields && Object.keys(campaign.fields).length > 0 && (
          <div className="pt-4 border-t">
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground block mb-2">
              Submitted Fields
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {Object.entries(campaign.fields).map(([key, value]) => (
                <div key={key} className="rounded-lg border bg-muted/20 p-2">
                  <span className="text-muted-foreground block text-[11px]">{key}</span>
                  <span className="font-mono text-foreground break-all">{String(value)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Inline Asset Review Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-foreground">Creative Assets Review</h2>
            <p className="text-xs text-muted-foreground">
              Review submitted images, URLs, and text assets associated with this campaign.
            </p>
          </div>
          <Badge variant="outline">{campaign.assets.length} Assets</Badge>
        </div>

        {campaign.assets.length === 0 ? (
          <p className="text-xs text-muted-foreground italic py-4 text-center border rounded-xl">
            No creative assets uploaded for this campaign.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {campaign.assets.map((asset) => (
              <div key={asset.id} className="rounded-2xl border bg-card p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-xs text-foreground truncate">{asset.original_name}</span>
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
                  >
                    {asset.review_status.replace('_', ' ')}
                  </Badge>
                </div>

                {/* Asset Preview */}
                <div className="rounded-lg border bg-muted/30 p-3 text-xs overflow-hidden">
                  {asset.mime_type?.startsWith('image/') ? (
                    <div className="space-y-2">
                      <img src={asset.url} alt={asset.original_name} className="h-32 w-full object-cover rounded-md border" />
                      <a href={asset.url} target="_blank" rel="noopener noreferrer" className="text-[11px] text-primary hover:underline inline-flex items-center gap-1">
                        Open Full Image <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  ) : (
                    <a href={asset.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-mono break-all inline-flex items-center gap-1">
                      {asset.url} <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                {/* Per-asset Review Action buttons */}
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
                      className="h-7 text-xs border-rose-500/30 text-rose-600 dark:text-rose-400"
                    >
                      Reject Asset
                    </Button>
                    <Button
                      size="sm"
                      disabled={reviewAsset.isPending}
                      onClick={() => reviewAsset.mutate({ assetId: asset.id, status: 'approved' })}
                      className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      Approve Asset
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Campaign Rejection Modal */}
      <Modal
        isOpen={isRejectModalOpen}
        onClose={() => setIsRejectModalOpen(false)}
        title="Reject Campaign Submission"
        description="Provide a clear rejection reason for the advertiser organization (5–1000 characters)."
      >
        <form onSubmit={handleCampaignRejectSubmit} className="space-y-4 pt-2">
          {rejectError && (
            <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-600">
              {rejectError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Rejection Reason mandatory
            </label>
            <textarea
              rows={4}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Creative asset text contains unverified promotional claims violating ad guidelines..."
              required
              className="w-full rounded-lg border bg-background p-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button type="button" variant="outline" onClick={() => setIsRejectModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={rejectCampaign.isPending}>
              {rejectCampaign.isPending ? 'Rejecting...' : 'Confirm Campaign Rejection'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Asset Rejection Modal */}
      <Modal
        isOpen={!!selectedAsset}
        onClose={() => setSelectedAsset(null)}
        title={`Reject Asset: ${selectedAsset?.original_name}`}
        description="Reason required (5–500 characters)."
      >
        <form onSubmit={handleAssetRejectSubmit} className="space-y-4 pt-2">
          {assetRejectError && (
            <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-600">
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
              placeholder="Describe asset issue..."
              required
              className="w-full rounded-lg border bg-background p-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button type="button" variant="outline" onClick={() => setSelectedAsset(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={reviewAsset.isPending}>
              {reviewAsset.isPending ? 'Rejecting...' : 'Confirm Asset Rejection'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
