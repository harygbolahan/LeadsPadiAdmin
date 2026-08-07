import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FileText,
  Clock,
  Building2,
  Sparkles,
} from 'lucide-react';
import { useAdminStore } from '@/stores/useAdminStore';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/Modal';
import { formatNaira, formatDateTime } from '@/lib/formatters';
import type { Asset } from '@/types/admin';

export function CampaignDetailPage() {
  const { uuid } = useParams<{ uuid: string }>();
  const campaigns = useAdminStore((s) => s.campaigns);
  const approveCampaign = useAdminStore((s) => s.approveCampaign);
  const rejectCampaign = useAdminStore((s) => s.rejectCampaign);
  const cancelCampaign = useAdminStore((s) => s.cancelCampaign);
  const reviewAsset = useAdminStore((s) => s.reviewAsset);
  const canApprove = useAdminPermission('campaigns.approve');

  const campaign = campaigns.find((c) => c.id === uuid) || campaigns[0];

  // Rejection modal state for campaign
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectError, setRejectError] = useState('');

  // Asset rejection modal state
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [assetRejectionReason, setAssetRejectionReason] = useState('');
  const [assetRejectError, setAssetRejectError] = useState('');

  // Valid lifecycle transition checks
  const canBeApproved = campaign.status === 'pending_review';
  const canBeRejected = campaign.status === 'pending_review' || campaign.status === 'draft';
  const canBeCancelled = ['active', 'paused', 'pending_review', 'approved', 'syncing'].includes(campaign.status);

  const handleCampaignRejectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRejectError('');
    if (rejectionReason.length < 5 || rejectionReason.length > 1000) {
      setRejectError('Rejection reason must be between 5 and 1000 characters.');
      return;
    }
    rejectCampaign(campaign.id, rejectionReason);
    setIsRejectModalOpen(false);
    setRejectionReason('');
  };

  const handleAssetRejectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAssetRejectError('');
    if (!selectedAsset) return;
    if (assetRejectionReason.length < 5 || assetRejectionReason.length > 500) {
      setAssetRejectError('Asset rejection reason must be between 5 and 500 characters.');
      return;
    }
    reviewAsset(campaign.id, selectedAsset.id, 'rejected', assetRejectionReason);
    setSelectedAsset(null);
    setAssetRejectionReason('');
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
              disabled={!canBeCancelled}
              onClick={() => cancelCampaign(campaign.id)}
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
              disabled={!canBeApproved}
              onClick={() => approveCampaign(campaign.id)}
              className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <CheckCircle2 className="h-4 w-4" />
              Approve Campaign
            </Button>
          </div>
        )}
      </div>

      {/* Main Campaign Header */}
      <div className="rounded-2xl border bg-card p-6 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold text-foreground">{campaign.title}</h1>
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
                {formatNaira(campaign.total_budget_cents)}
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
              <span className="font-semibold text-foreground">{campaign.organization_name}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Sparkles className="h-4 w-4 text-primary" />
            <div>
              <span className="text-muted-foreground block text-[11px]">Campaign Type</span>
              <span className="font-semibold text-foreground">{campaign.type_display_name}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <FileText className="h-4 w-4 text-primary" />
            <div>
              <span className="text-muted-foreground block text-[11px]">Target Platform</span>
              <span className="font-semibold text-foreground">{campaign.platform}</span>
            </div>
          </div>
        </div>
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {campaign.assets.map((asset) => (
            <div key={asset.id} className="rounded-2xl border bg-card p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-foreground">{asset.title}</span>
                <Badge
                  variant={
                    asset.status === 'approved'
                      ? 'success'
                      : asset.status === 'rejected'
                      ? 'destructive'
                      : 'warning'
                  }
                >
                  {asset.status}
                </Badge>
              </div>

              {/* Asset Preview */}
              <div className="rounded-lg border bg-muted/30 p-3 text-xs overflow-hidden">
                {asset.type === 'image' ? (
                  <div className="space-y-2">
                    <img
                      src={asset.url}
                      alt={asset.title}
                      className="h-32 w-full object-cover rounded-md border"
                    />
                    <a
                      href={asset.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] text-primary hover:underline inline-flex items-center gap-1"
                    >
                      Open Full Image <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ) : (
                  <a
                    href={asset.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline font-mono break-all inline-flex items-center gap-1"
                  >
                    {asset.url} <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              {asset.rejection_reason && (
                <div className="text-[11px] text-rose-600 dark:text-rose-400 bg-rose-500/10 p-2 rounded-md">
                  <strong>Asset Reject Note:</strong> {asset.rejection_reason}
                </div>
              )}

              {/* Per-asset Review Action buttons */}
              {canApprove && (
                <div className="flex items-center justify-end gap-2 pt-2 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedAsset(asset);
                      setAssetRejectionReason('');
                    }}
                    className="h-7 text-xs border-rose-500/30 text-rose-600 dark:text-rose-400"
                  >
                    Reject Asset
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => reviewAsset(campaign.id, asset.id, 'approved')}
                    className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    Approve Asset
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Sync Logs Timeline */}
      <div className="rounded-2xl border bg-card p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b pb-4">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            <h3 className="font-bold text-foreground text-sm">Platform Engine Sync History</h3>
          </div>
          <Badge variant="outline">{campaign.sync_logs.length} Log Entries</Badge>
        </div>

        <div className="space-y-3">
          {campaign.sync_logs.length === 0 ? (
            <p className="text-xs text-muted-foreground italic">No engine sync events recorded yet.</p>
          ) : (
            campaign.sync_logs.map((log) => (
              <div key={log.id} className="flex items-start gap-3 text-xs border-l-2 border-primary/40 pl-3 py-1">
                <div className="flex-1">
                  <span className="font-semibold text-foreground">{log.message}</span>
                  <span className="text-muted-foreground block text-[11px]">
                    {formatDateTime(log.timestamp)}
                  </span>
                </div>
                <Badge variant={log.status === 'success' ? 'success' : 'destructive'}>
                  {log.status}
                </Badge>
              </div>
            ))
          )}
        </div>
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
            <Button type="submit" variant="destructive">
              Confirm Campaign Rejection
            </Button>
          </div>
        </form>
      </Modal>

      {/* Asset Rejection Modal */}
      <Modal
        isOpen={!!selectedAsset}
        onClose={() => setSelectedAsset(null)}
        title={`Reject Asset: ${selectedAsset?.title}`}
        description="Reason required (≤500 characters)."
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
            <Button type="submit" variant="destructive">
              Confirm Asset Rejection
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
