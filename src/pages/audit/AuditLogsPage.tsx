import { useState } from 'react';
import { History, Eye, Calendar, AlertTriangle } from 'lucide-react';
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
  // "event" filter actually matches against the log's `description` field, not a
  // literal `event` column (which is almost always null in this codebase) — see audit-logs.md.
  const [eventSearch, setEventSearch] = useState('');

  // Date Range state with 366-day cap — the backend's own overflow error on this
  // endpoint has no `error_code`, so this is clamped client-side.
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

  const properties = selectedLog?.properties ?? {};
  const before = (properties.before as Record<string, unknown>) ?? {};
  const after = (properties.after as Record<string, unknown>) ?? {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <History className="h-6 w-6 text-primary" />
          System Audit Trail Logs
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Cursor-paginated audit trail of all administrative actions with property before/after state diffs.
        </p>
      </div>

      {/* Date Cap Alert */}
      {dateError && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-400">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{dateError}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border bg-card p-4 shadow-xs">
        <input
          type="text"
          value={eventSearch}
          onChange={(e) => {
            setEventSearch(e.target.value);
            setCursor(undefined);
            setCursorHistory([]);
          }}
          placeholder="Filter Event Name (e.g. role_permissions_updated)..."
          className="rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
        />

        {/* Date Filters */}
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            type="date"
            value={fromDate}
            onChange={(e) => handleDateChange(e.target.value, toDate)}
            className="w-full rounded-md border bg-background px-2 py-1 text-xs"
          />
          <span className="text-xs text-muted-foreground">to</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => handleDateChange(fromDate, e.target.value)}
            className="w-full rounded-md border bg-background px-2 py-1 text-xs"
          />
        </div>
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Event Name</TableHead>
            <TableHead>Causer</TableHead>
            <TableHead>Target Subject</TableHead>
            <TableHead>Timestamp</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={5} className="text-center py-8 text-muted-foreground text-xs">
                Loading audit logs...
              </TableCell>
            </TableRow>
          ) : logs.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="text-center py-8 text-muted-foreground text-xs">
                No audit log entries match the specified filters.
              </TableCell>
            </TableRow>
          ) : (
            logs.map((log) => (
              <TableRow key={log.id}>
                <TableCell className="font-semibold text-foreground">
                  <Badge variant="primary">{log.description}</Badge>
                  <span className="text-[10px] text-muted-foreground block mt-1">{log.log_name}</span>
                </TableCell>
                <TableCell className="text-xs">
                  <span className="font-medium text-foreground">{log.causer_name ?? 'System'}</span>
                  {log.causer_type && (
                    <span className="text-muted-foreground block text-[11px]">
                      {log.causer_type.split('\\').pop()} #{log.causer_id}
                    </span>
                  )}
                </TableCell>
                <TableCell className="text-xs font-mono">
                  {log.subject_type ? (
                    <>
                      {log.subject_type.split('\\').pop()} <span className="text-muted-foreground">#{log.subject_id ?? '—'}</span>
                    </>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {formatDateTime(log.created_at)}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedLog(log)}
                    className="h-8 gap-1"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Inspect Diff Drawer
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <CursorPagination hasMore={!!nextCursor} hasPrevious={cursorHistory.length > 0} onNext={handleNext} onPrev={handlePrev} />

      {/* Slide-over Drawer for Audit Log Entry Visual Diff */}
      <Drawer
        isOpen={!!selectedLog}
        onClose={() => setSelectedLog(null)}
        title={`Audit Log Diff: ${selectedLog?.description}`}
        description={`Executed by ${selectedLog?.causer_name ?? 'System'} on ${selectedLog?.subject_type?.split('\\').pop() ?? 'unknown subject'}${selectedLog?.subject_id ? ` #${selectedLog.subject_id}` : ''}`}
        size="lg"
      >
        <div className="space-y-4 pt-2">
          {selectedLog && (Object.keys(before).length > 0 || Object.keys(after).length > 0) ? (
            <DiffViewer before={before} after={after} />
          ) : selectedLog ? (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground italic">
                This entry's properties don't follow the before/after shape — raw dump below.
              </p>
              <pre className="rounded-lg border bg-muted/20 p-4 text-[11px] font-mono overflow-x-auto">
                {JSON.stringify(selectedLog.properties, null, 2)}
              </pre>
            </div>
          ) : null}
          <div className="flex justify-end pt-4 border-t">
            <Button variant="outline" onClick={() => setSelectedLog(null)}>
              Close Drawer
            </Button>
          </div>
        </div>
      </Drawer>
    </div>
  );
}
