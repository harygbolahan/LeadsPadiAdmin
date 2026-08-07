import { Link } from 'react-router-dom';
import { ShieldAlert, RotateCcw, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useAdminStore } from '@/stores/useAdminStore';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { formatDateTime } from '@/lib/formatters';

export function SyncFailedPage() {
  const campaigns = useAdminStore((s) => s.campaigns);
  const retryCampaignSync = useAdminStore((s) => s.retryCampaignSync);
  const canApprove = useAdminPermission('campaigns.approve');

  const failedCampaigns = campaigns.filter((c) => c.status === 'sync_failed');

  return (
    <div className="space-y-6">
      {/* Back Link */}
      <Link
        to="/admin/campaigns"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-medium"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Moderation Queue
      </Link>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2 text-rose-600 dark:text-rose-400">
            <ShieldAlert className="h-6 w-6" />
            Sync-Failed Operational Queue
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Campaigns whose background engine syncs or API webhook events failed.
          </p>
        </div>
        <Badge variant="destructive" className="py-1 px-3 text-sm font-bold">
          {failedCampaigns.length} Active Failures
        </Badge>
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Campaign Title</TableHead>
            <TableHead>Organization</TableHead>
            <TableHead>Platform Target</TableHead>
            <TableHead>Last Error Log Message</TableHead>
            <TableHead>Failed At</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {failedCampaigns.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                <div className="flex flex-col items-center gap-2">
                  <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                  <span className="font-semibold text-foreground">Zero Sync Failures</span>
                  <span className="text-xs">All background engine jobs are operating normally.</span>
                </div>
              </TableCell>
            </TableRow>
          ) : (
            failedCampaigns.map((c) => {
              const lastLog = c.sync_logs[c.sync_logs.length - 1];
              return (
                <TableRow key={c.id}>
                  <TableCell className="font-semibold text-foreground">
                    <Link to={`/admin/campaigns/${c.id}`} className="hover:text-primary transition-colors">
                      {c.title}
                    </Link>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{c.organization_name}</TableCell>
                  <TableCell className="text-xs font-medium">{c.platform}</TableCell>
                  <TableCell className="text-xs text-rose-600 dark:text-rose-400 max-w-xs font-mono truncate">
                    {lastLog?.message || 'Webhook timeout'}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDateTime(lastLog?.timestamp || c.created_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    {canApprove && (
                      <Button
                        size="sm"
                        onClick={() => retryCampaignSync(c.id)}
                        className="h-8 gap-1.5 bg-primary hover:bg-primary/90"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Retry Engine Sync
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}
