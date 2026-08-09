import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, RotateCcw, ArrowLeft, CheckCircle2, AlertTriangle } from 'lucide-react';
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
        className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors group"
      >
        <div className="p-1 rounded-md bg-muted group-hover:bg-primary/10 group-hover:text-primary transition-colors">
          <ArrowLeft className="h-3.5 w-3.5" />
        </div>
        <span>Back to Campaign Moderation Queue</span>
      </Link>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              Sync-Failed Operational Queue
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Campaigns whose integration push to the platform sync engine failed.
            </p>
          </div>
        </div>
      </div>

      {/* Operational Warning Banner */}
      <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-4 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="text-xs font-bold text-rose-700 dark:text-rose-400 block">
              Integration Push Errors Detected
            </span>
            <p className="text-xs text-rose-600/90 dark:text-rose-400/90">
              Retrying sync re-queues the campaign payload into the background worker queue.
            </p>
          </div>
        </div>
      </div>

      {/* Sync Failed Table */}
      <div className="rounded-2xl border bg-card shadow-2xs overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead className="font-semibold text-xs text-foreground">Campaign Title</TableHead>
              <TableHead className="font-semibold text-xs text-foreground">Platform & Type</TableHead>
              <TableHead className="font-semibold text-xs text-foreground">Status</TableHead>
              <TableHead className="font-semibold text-xs text-foreground">Last Updated</TableHead>
              <TableHead className="font-semibold text-xs text-foreground text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-12 text-muted-foreground text-xs">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <div className="h-5 w-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    <span>Loading sync-failed campaigns...</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : failedCampaigns.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <CheckCircle2 className="h-10 w-10 text-emerald-500" />
                    <span className="font-bold text-foreground text-sm">Zero Sync Failures</span>
                    <span className="text-xs">All background engine jobs are operating normally.</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              failedCampaigns.map((c) => (
                <TableRow key={c.id} className="hover:bg-muted/30 transition-colors">
                  <TableCell className="font-medium text-foreground">
                    <Link
                      to={`/admin/campaigns/${c.id}`}
                      state={{ campaign: c }}
                      className="hover:text-primary transition-colors block font-semibold text-xs"
                    >
                      {c.name}
                    </Link>
                    <span className="text-[10px] font-mono text-muted-foreground block truncate max-w-[200px]">
                      ID: {c.id}
                    </span>
                  </TableCell>

                  <TableCell className="text-xs">
                    <div className="flex flex-col">
                      <span className="font-semibold text-foreground">{c.campaign_type?.display_name || 'Standard'}</span>
                      <span className="text-[10px] font-medium text-primary/80 uppercase tracking-wider">
                        {c.campaign_type?.platform || 'General'}
                      </span>
                    </div>
                  </TableCell>

                  <TableCell>
                    <Badge variant="destructive" className="capitalize text-[11px] py-0.5">
                      {c.status.replace('_', ' ')}
                    </Badge>
                  </TableCell>

                  <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                    {formatDateTime(c.updated_at)}
                  </TableCell>

                  <TableCell className="text-right">
                    {canApprove && (
                      <Button
                        size="sm"
                        disabled={retrySync.isPending}
                        onClick={() => retrySync.mutate(c.id)}
                        className="h-8 text-xs gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-2xs"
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
      </div>

      <CursorPagination
        hasMore={!!nextCursor}
        hasPrevious={cursorHistory.length > 0}
        onNext={handleNext}
        onPrev={handlePrev}
      />
    </div>
  );
}
