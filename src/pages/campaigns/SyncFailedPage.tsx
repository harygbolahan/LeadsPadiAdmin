import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, RotateCcw, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useSyncFailedCampaigns, useRetrySync } from '@/hooks/api/useCampaigns';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { CursorPagination } from '@/components/ui/Pagination';
import { formatDateTime } from '@/lib/formatters';

export function SyncFailedPage() {
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const [cursorHistory, setCursorHistory] = useState<(string | undefined)[]>([]);
  const { data, isLoading } = useSyncFailedCampaigns(cursor);
  const retrySync = useRetrySync();
  const canApprove = useAdminPermission('campaigns.approve');

  const failedCampaigns = data?.data ?? [];
  const nextCursorUrl = data?.links?.next;
  const nextCursor = nextCursorUrl ? new URL(nextCursorUrl).searchParams.get('cursor') ?? undefined : undefined;

  const handleNext = () => {
    if (!nextCursor) return;
    setCursorHistory((h) => [...h, cursor]);
    setCursor(nextCursor);
  };

  const handlePrev = () => {
    setCursorHistory((h) => {
      const next = [...h];
      const prevCursor = next.pop();
      setCursor(prevCursor);
      return next;
    });
  };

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
            Campaigns whose integration push to the platform sync engine failed.
          </p>
        </div>
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Campaign Title</TableHead>
            <TableHead>Type & Platform</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Last Updated</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={5} className="text-center py-8 text-muted-foreground text-xs">
                Loading sync-failed campaigns...
              </TableCell>
            </TableRow>
          ) : failedCampaigns.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                <div className="flex flex-col items-center gap-2">
                  <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                  <span className="font-semibold text-foreground">Zero Sync Failures</span>
                  <span className="text-xs">All background engine jobs are operating normally.</span>
                </div>
              </TableCell>
            </TableRow>
          ) : (
            failedCampaigns.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="font-semibold text-foreground">
                  <Link to={`/admin/campaigns/${c.id}`} state={{ campaign: c }} className="hover:text-primary transition-colors">
                    {c.name}
                  </Link>
                </TableCell>
                <TableCell className="text-xs">
                  <span className="font-medium text-foreground">{c.campaign_type?.display_name}</span>
                  <span className="text-muted-foreground block text-[11px]">{c.campaign_type?.platform}</span>
                </TableCell>
                <TableCell>
                  <Badge variant="destructive">{c.status.replace('_', ' ')}</Badge>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{formatDateTime(c.updated_at)}</TableCell>
                <TableCell className="text-right">
                  {canApprove && (
                    <Button
                      size="sm"
                      disabled={retrySync.isPending}
                      onClick={() => retrySync.mutate(c.id)}
                      className="h-8 gap-1.5 bg-primary hover:bg-primary/90"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Retry Engine Sync
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <CursorPagination
        hasMore={!!nextCursor}
        hasPrevious={cursorHistory.length > 0}
        onNext={handleNext}
        onPrev={handlePrev}
      />
    </div>
  );
}
