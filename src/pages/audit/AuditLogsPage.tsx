import { useState } from 'react';
import { History, Eye, Calendar, AlertTriangle, Search, X, Shield } from 'lucide-react';
import { useAuditLogs } from '@/hooks/api/useAuditLogs';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Drawer } from '@/components/ui/Drawer';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { CursorPagination } from '@/components/ui/Pagination';
import { DiffViewer } from '@/components/ui/DiffViewer';
import { formatDateTime } from '@/lib/formatters';
import type { AuditLog } from '@/types/admin';

export function AuditLogsPage() {
  const [eventSearch, setEventSearch] = useState('');

  // Date Range state with 366-day cap
  const now = new Date();
  const today = now.toISOString().split('T')[0];
  const thirtyDaysAgoDate = new Date(now);
  thirtyDaysAgoDate.setDate(thirtyDaysAgoDate.getDate() - 30);
  const thirtyDaysAgo = thirtyDaysAgoDate.toISOString().split('T')[0];

  const [fromDate, setFromDate] = useState(thirtyDaysAgo);
  const [toDate, setToDate] = useState(today);
  const [dateError, setDateError] = useState('');

  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const [cursorHistory, setCursorHistory] = useState<(string | undefined)[]>([]);

  const { data, isLoading } = useAuditLogs({
    event: eventSearch.trim() || undefined,
    from: dateError ? undefined : fromDate,
    to: dateError ? undefined : toDate,
    cursor,
  });

  const logs = data?.data ?? [];
  const nextCursorUrl = data?.links?.next;
  const nextCursor = nextCursorUrl ? new URL(nextCursorUrl).searchParams.get('cursor') ?? undefined : undefined;

  // Detail Drawer State
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  const handleDateChange = (newFrom: string, newTo: string) => {
    setFromDate(newFrom);
    setToDate(newTo);
    setDateError('');
    setCursor(undefined);
    setCursorHistory([]);

    if (newFrom && newTo) {
      const fromMs = new Date(newFrom).getTime();
      const toMs = new Date(newTo).getTime();
      const diffDays = Math.ceil((toMs - fromMs) / (1000 * 60 * 60 * 24));

      if (diffDays < 0) {
        setDateError('End date cannot be prior to start date.');
      } else if (diffDays > 366) {
        setDateError('Date range exceeds maximum allowed cap of 366 days.');
      }
    }
  };

  const applyPreset = (days: number) => {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - days);
    handleDateChange(start.toISOString().split('T')[0], end.toISOString().split('T')[0]);
  };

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

  // Helper for event badge color styling
  const getEventBadgeClass = (description: string) => {
    const desc = description.toLowerCase();
    if (desc.includes('delete') || desc.includes('remove') || desc.includes('destroy')) {
      return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20';
    }
    if (desc.includes('create') || desc.includes('add') || desc.includes('fund')) {
      return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20';
    }
    if (desc.includes('update') || desc.includes('edit') || desc.includes('change')) {
      return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20';
    }
    return 'bg-primary/10 text-primary border border-primary/20';
  };

  const properties = selectedLog?.properties ?? {};
  const before = (properties.before as Record<string, unknown>) ?? {};
  const after = (properties.after as Record<string, unknown>) ?? {};

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card rounded-2xl border border-border p-6 shadow-xs">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary shrink-0 border border-primary/20">
            <History className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black tracking-tight text-foreground">System Audit Logs</h1>
              <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-bold border border-primary/20">
                Security Trail
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Comprehensive audit stream of administrative actions, permission mutations, and property state diffs.
            </p>
          </div>
        </div>
      </div>

      {/* Date Cap Alert */}
      {dateError && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs font-bold text-rose-600 dark:text-rose-400">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{dateError}</span>
        </div>
      )}

      {/* Filter & Date Controls */}
      <div className="bg-card rounded-2xl border border-border p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {/* Event Search Input */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={eventSearch}
              onChange={(e) => {
                setEventSearch(e.target.value);
                setCursor(undefined);
                setCursorHistory([]);
              }}
              placeholder="Search event name (e.g. role_updated)..."
              className="w-full rounded-xl border border-input bg-background pl-10 pr-9 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/40 transition-colors"
            />
            {eventSearch && (
              <button
                type="button"
                onClick={() => {
                  setEventSearch('');
                  setCursor(undefined);
                  setCursorHistory([]);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Quick Date Range Presets */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => applyPreset(7)}
              className="px-3 py-2 rounded-xl text-xs font-bold bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors flex-1"
            >
              Last 7D
            </button>
            <button
              type="button"
              onClick={() => applyPreset(30)}
              className="px-3 py-2 rounded-xl text-xs font-bold bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors flex-1"
            >
              Last 30D
            </button>
            <button
              type="button"
              onClick={() => applyPreset(90)}
              className="px-3 py-2 rounded-xl text-xs font-bold bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors flex-1"
            >
              Last 90D
            </button>
          </div>

          {/* Date Picker Range Inputs */}
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
            <input
              type="date"
              value={fromDate}
              onChange={(e) => handleDateChange(e.target.value, toDate)}
              className="w-full rounded-xl border border-input bg-background px-3 py-1.5 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-colors"
            />
            <span className="text-xs font-bold text-muted-foreground">to</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => handleDateChange(fromDate, e.target.value)}
              className="w-full rounded-xl border border-input bg-background px-3 py-1.5 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-card rounded-2xl border border-border shadow-xs overflow-hidden space-y-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="font-bold text-[11px] uppercase tracking-wider">Event &amp; Action</TableHead>
                <TableHead className="font-bold text-[11px] uppercase tracking-wider">Causer (Admin / System)</TableHead>
                <TableHead className="font-bold text-[11px] uppercase tracking-wider">Target Subject</TableHead>
                <TableHead className="font-bold text-[11px] uppercase tracking-wider">Timestamp</TableHead>
                <TableHead className="font-bold text-[11px] uppercase tracking-wider text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-12 text-xs font-semibold text-muted-foreground">
                    Loading audit trail entries...
                  </TableCell>
                </TableRow>
              ) : logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <History className="h-8 w-8 text-muted-foreground/50" />
                      <p className="text-xs font-bold text-foreground">No audit trail entries match your filters.</p>
                      <p className="text-[11px] text-muted-foreground">Adjust date range or clear search filter to view more logs.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                logs.map((log) => (
                  <TableRow key={log.id} className="hover:bg-muted/30 transition-colors">
                    <TableCell>
                      <Badge className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md ${getEventBadgeClass(log.description)}`}>
                        {log.description}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground font-mono block mt-1">Log: {log.log_name}</span>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-primary/10 text-primary font-bold text-[10px] flex items-center justify-center shrink-0">
                          {log.causer_name ? log.causer_name.charAt(0).toUpperCase() : <Shield className="w-3 h-3" />}
                        </div>
                        <div>
                          <span className="text-xs font-bold text-foreground block">{log.causer_name ?? 'System Automated'}</span>
                          {log.causer_type && (
                            <span className="text-[10px] text-muted-foreground font-mono">
                              {log.causer_type.split('\\').pop()} #{log.causer_id}
                            </span>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="text-xs font-mono">
                      {log.subject_type ? (
                        <span className="inline-flex items-center gap-1 bg-muted px-2 py-0.5 rounded-md border border-border text-[11px] font-semibold text-foreground">
                          {log.subject_type.split('\\').pop()}{' '}
                          <span className="text-primary font-mono font-bold">#{log.subject_id ?? '—'}</span>
                        </span>
                      ) : (
                        <span className="text-muted-foreground italic text-[11px]">—</span>
                      )}
                    </TableCell>

                    <TableCell className="text-xs font-medium text-muted-foreground">{formatDateTime(log.created_at)}</TableCell>

                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedLog(log)}
                        className="h-8 gap-1.5 font-bold text-xs hover:bg-primary/10 hover:text-primary"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Inspect Diff
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <div className="p-4 border-t border-border">
          <CursorPagination hasMore={!!nextCursor} hasPrevious={cursorHistory.length > 0} onNext={handleNext} onPrev={handlePrev} />
        </div>
      </div>

      {/* Slide-over Drawer for Audit Log Entry Visual Diff */}
      <Drawer
        isOpen={!!selectedLog}
        onClose={() => setSelectedLog(null)}
        title={`Audit Log Diff: ${selectedLog?.description}`}
        description={`Executed by ${selectedLog?.causer_name ?? 'System'} on ${selectedLog?.subject_type?.split('\\').pop() ?? 'unknown subject'}${selectedLog?.subject_id ? ` #${selectedLog.subject_id}` : ''}`}
        size="lg"
      >
        <div className="space-y-4 pt-2">
          {selectedLog && (
            <div className="rounded-xl border border-border bg-muted/30 p-4 text-xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-muted-foreground">Log Entry ID: <code className="font-mono font-bold text-foreground">{selectedLog.id}</code></span>
                <span className="text-muted-foreground">Executed At: <strong className="text-foreground">{formatDateTime(selectedLog.created_at)}</strong></span>
              </div>
              <div className="flex items-center gap-2 pt-1 border-t border-border/50">
                <Badge className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 ${getEventBadgeClass(selectedLog.description)}`}>
                  {selectedLog.description}
                </Badge>
                <span className="text-muted-foreground font-mono text-[11px]">Subject: {selectedLog.subject_type ?? 'None'} #{selectedLog.subject_id ?? '—'}</span>
              </div>
            </div>
          )}

          {selectedLog && (Object.keys(before).length > 0 || Object.keys(after).length > 0) ? (
            <DiffViewer before={before} after={after} />
          ) : selectedLog ? (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground font-medium italic">
                This entry's properties do not contain before/after state pairs — raw payload below:
              </p>
              <pre className="rounded-xl border border-border bg-muted/40 p-4 text-[11px] font-mono overflow-x-auto text-foreground">
                {JSON.stringify(selectedLog.properties, null, 2)}
              </pre>
            </div>
          ) : null}

          <div className="flex justify-end pt-4 border-t border-border">
            <Button variant="outline" onClick={() => setSelectedLog(null)} className="font-bold text-xs">
              Close Drawer
            </Button>
          </div>
        </div>
      </Drawer>
    </div>
  );
}

