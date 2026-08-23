import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, RotateCcw, ArrowLeft, CheckCircle2, AlertTriangle, ChevronRight } from 'lucide-react';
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
      {/* ── Back link ── */}
      <Link
        to="/admin/campaigns"
        className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors group"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-muted group-hover:bg-primary/10 group-hover:text-primary transition-colors">
          <ArrowLeft className="h-3.5 w-3.5" />
        </span>
        Back to Campaign Queue
      </Link>

      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 shrink-0">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Sync-Failed Queue</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Campaigns whose integration push to the sync engine failed.
            </p>
          </div>
        </div>
      </div>

      {/* ── Warning Banner ── */}
      <div className="rounded-2xl border border-rose-500/25 bg-rose-500/6 shadow-card p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="flex items-start gap-3 flex-1">
          <AlertTriangle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="text-xs font-bold text-rose-700 dark:text-rose-400 block">
              Integration Push Errors Detected
            </span>
            <p className="text-xs text-rose-600/80 dark:text-rose-400/80">
              Retrying sync re-queues the campaign payload into the background worker queue.
            </p>
          </div>
        </div>
      </div>

      {/* ── Sync Failed Table ── */}
      <div className="rounded-2xl bg-card border border-border shadow-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground pl-5">
                Campaign
              </TableHead>
              <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground">
                Platform & Type
              </TableHead>
              <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground">
                Status
              </TableHead>
              <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground">
                Last Updated
              </TableHead>
              <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground text-right pr-5">
                Action
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-16">
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <div className="h-5 w-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    <span className="text-xs">Loading sync-failed campaigns…</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : failedCampaigns.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-16">
                  <div className="flex flex-col items-center gap-3">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10">
                      <CheckCircle2 className="h-7 w-7 text-emerald-500" />
                    </div>
                    <div>
                      <span className="font-bold text-foreground text-sm block">Zero Sync Failures</span>
                      <span className="text-xs text-muted-foreground">All background engine jobs are operating normally.</span>
                    </div>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              failedCampaigns.map((c) => (
                <TableRow key={c.id} className="hover:bg-muted/20 transition-colors border-b border-border/60 last:border-0">
                  <TableCell className="pl-5 py-4">
                    <Link
                      to={`/admin/campaigns/${c.id}`}
                      state={{ campaign: c }}
                      className="font-semibold text-sm text-foreground hover:text-primary transition-colors block"
                    >
                      {c.name}
                    </Link>
                    <span className="text-[10px] font-mono text-muted-foreground block truncate max-w-[220px]">
                      {c.id}
                    </span>
                  </TableCell>

                  <TableCell className="py-4">
                    <span className="font-semibold text-xs text-foreground block">
                      {c.campaign_type?.display_name || 'Standard'}
                    </span>
                    <span className="text-[10px] font-semibold text-primary/80 uppercase tracking-wider">
                      {c.campaign_type?.platform?.name || 'General'}
                    </span>
                  </TableCell>

                  <TableCell className="py-4">
                    <Badge variant="destructive" className="capitalize text-[11px]">
                      {c.status.replace(/_/g, ' ')}
                    </Badge>
                  </TableCell>

                  <TableCell className="text-xs text-muted-foreground whitespace-nowrap py-4">
                    {formatDateTime(c.updated_at)}
                  </TableCell>

                  <TableCell className="text-right pr-5 py-4">
                    <div className="flex items-center justify-end gap-2">
                      {canApprove && (
                        <Button
                          size="sm"
                          disabled={retrySync.isPending}
                          onClick={() => retrySync.mutate(c.id)}
                          className="h-8 text-xs gap-1.5 font-semibold"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Retry Sync
                        </Button>
                      )}
                      <Link to={`/admin/campaigns/${c.id}`} state={{ campaign: c }}>
                        <Button variant="ghost" size="sm" className="h-8 text-xs gap-1 text-muted-foreground hover:text-foreground">
                          <ChevronRight className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                    </div>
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
