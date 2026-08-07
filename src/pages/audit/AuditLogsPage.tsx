import { useState, useMemo } from 'react';
import { History, Eye, Calendar, AlertTriangle } from 'lucide-react';
import { useAdminStore } from '@/stores/useAdminStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Drawer } from '@/components/ui/Drawer';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { CursorPagination } from '@/components/ui/Pagination';
import { DiffViewer } from '@/components/ui/DiffViewer';
import { formatDateTime } from '@/lib/formatters';
import type { AuditLog } from '@/types/admin';

export function AuditLogsPage() {
  const auditLogs = useAdminStore((s) => s.auditLogs);

  // Filters State
  const [causerSearch, setCauserSearch] = useState('');
  const [subjectSearch, setSubjectSearch] = useState('');
  const [eventSearch, setEventSearch] = useState('');

  // Date Range state with 366-day cap
  const today = new Date().toISOString().split('T')[0];
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0];
  const [fromDate, setFromDate] = useState(thirtyDaysAgo);
  const [toDate, setToDate] = useState(today);
  const [dateError, setDateError] = useState('');

  // Detail Drawer State
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  const handleDateChange = (newFrom: string, newTo: string) => {
    setFromDate(newFrom);
    setToDate(newTo);
    setDateError('');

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

  const filteredLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      const matchesCauser =
        !causerSearch ||
        log.causer_name.toLowerCase().includes(causerSearch.toLowerCase()) ||
        log.causer_id.includes(causerSearch);
      const matchesSubject =
        !subjectSearch ||
        log.subject_type.toLowerCase().includes(subjectSearch.toLowerCase()) ||
        log.subject_id.includes(subjectSearch);
      const matchesEvent =
        !eventSearch || log.event.toLowerCase().includes(eventSearch.toLowerCase());
      return matchesCauser && matchesSubject && matchesEvent;
    });
  }, [auditLogs, causerSearch, subjectSearch, eventSearch]);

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
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 rounded-xl border bg-card p-4 shadow-xs">
        <input
          type="text"
          value={causerSearch}
          onChange={(e) => setCauserSearch(e.target.value)}
          placeholder="Filter Causer (e.g. Admin name)..."
          className="rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
        />

        <input
          type="text"
          value={subjectSearch}
          onChange={(e) => setSubjectSearch(e.target.value)}
          placeholder="Filter Subject (e.g. Coupon, Org)..."
          className="rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
        />

        <input
          type="text"
          value={eventSearch}
          onChange={(e) => setEventSearch(e.target.value)}
          placeholder="Filter Event Name..."
          className="rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
        />

        {/* Date Filters */}
        <div className="md:col-span-2 flex items-center gap-2">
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
            <TableHead>Causer Admin</TableHead>
            <TableHead>Target Subject</TableHead>
            <TableHead>Timestamp</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredLogs.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="text-center py-8 text-muted-foreground text-xs">
                No audit log entries match the specified filters.
              </TableCell>
            </TableRow>
          ) : (
            filteredLogs.map((log) => (
              <TableRow key={log.id}>
                <TableCell className="font-semibold text-foreground">
                  <Badge variant="primary">{log.event}</Badge>
                </TableCell>
                <TableCell className="text-xs">
                  <span className="font-medium text-foreground">{log.causer_name}</span>
                  <span className="text-muted-foreground block text-[11px]">
                    {log.causer_type} #{log.causer_id}
                  </span>
                </TableCell>
                <TableCell className="text-xs font-mono">
                  {log.subject_type} <span className="text-muted-foreground">#{log.subject_id}</span>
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

      <CursorPagination hasMore={false} onNext={() => {}} />

      {/* Slide-over Drawer for Audit Log Entry Visual Diff */}
      <Drawer
        isOpen={!!selectedLog}
        onClose={() => setSelectedLog(null)}
        title={`Audit Log Diff: ${selectedLog?.event}`}
        description={`Executed by ${selectedLog?.causer_name} on ${selectedLog?.subject_type} #${selectedLog?.subject_id}`}
        size="lg"
      >
        <div className="space-y-4 pt-2">
          {selectedLog && (
            <DiffViewer
              before={selectedLog.properties_before}
              after={selectedLog.properties_after}
            />
          )}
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
