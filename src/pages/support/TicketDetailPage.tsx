import React, { useState } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { ArrowLeft, Send, UserCheck, ShieldCheck, AlertTriangle } from 'lucide-react';
import { useAssignTicket, useUpdateTicketStatus, useAddTicketMessage } from '@/hooks/api/useSupportTickets';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { formatDateTime } from '@/lib/formatters';
import { ApiError } from '@/lib/apiClient';
import type { SupportTicket, TicketStatus } from '@/types/admin';

export function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const stateTicket = (location.state as { ticket?: SupportTicket } | null)?.ticket;

  const [ticket, setTicket] = useState<SupportTicket | null>(
    stateTicket ? { ...stateTicket, messages: stateTicket.messages ?? [] } : null,
  );

  const assignTicket = useAssignTicket();
  const updateTicketStatus = useUpdateTicketStatus();
  const addTicketMessage = useAddTicketMessage();
  const canManage = useAdminPermission('support.manage');

  const [replyMessage, setReplyMessage] = useState('');
  const [actionError, setActionError] = useState('');

  // Status Change Confirmation Modal State
  const [pendingStatusChange, setPendingStatusChange] = useState<TicketStatus | null>(null);

  if (!id) return null;

  const applyTicketUpdate = (updated: SupportTicket) =>
    setTicket((prev) => ({ ...updated, messages: updated.messages ?? prev?.messages ?? [] }));

  const handleAssignToMe = async () => {
    setActionError('');
    try {
      applyTicketUpdate(await assignTicket.mutateAsync({ ticketId: id }));
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  const handleExecuteStatusChange = async (status: TicketStatus) => {
    setActionError('');
    try {
      applyTicketUpdate(await updateTicketStatus.mutateAsync({ ticketId: id, status }));
      setPendingStatusChange(null);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  const handleSelectStatus = (status: TicketStatus) => {
    if (status === 'closed' || status === 'resolved') {
      setPendingStatusChange(status);
    } else {
      handleExecuteStatusChange(status);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyMessage.trim()) return;
    setActionError('');
    try {
      applyTicketUpdate(await addTicketMessage.mutateAsync({ ticketId: id, body: replyMessage.trim() }));
      setReplyMessage('');
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Back Link */}
      <Link
        to="/admin/support-tickets"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-medium"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Support Tickets Directory
      </Link>

      {actionError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs font-semibold text-rose-600 dark:text-rose-400">
          {actionError}
        </div>
      )}

      {!ticket && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3 text-xs text-amber-700 dark:text-amber-300">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <strong className="block">Ticket summary notice</strong>
            To load the complete message thread for this ticket, send a reply or re-assign the ticket status.
          </div>
        </div>
      )}

      {/* Ticket Header & Assignment Controls */}
      {ticket && (
        <div className="rounded-2xl border bg-card p-6 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-xl font-bold text-foreground">{ticket.subject}</h1>
                <Badge variant={ticket.priority === 'urgent' ? 'destructive' : 'warning'}>
                  Priority: {ticket.priority}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Ticket ID: <code className="font-mono">{ticket.id}</code> • Opened by {ticket.opened_by?.name}
              </p>
            </div>

            {canManage && (
              <div className="flex flex-wrap items-center gap-3 border-t md:border-t-0 pt-4 md:pt-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground font-medium">Assign:</span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={assignTicket.isPending}
                    onClick={handleAssignToMe}
                    className="h-8 text-xs gap-1"
                  >
                    <UserCheck className="h-3.5 w-3.5 text-primary" />
                    Assign to Me
                  </Button>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground font-medium">Status:</span>
                  <select
                    value={ticket.status}
                    disabled={updateTicketStatus.isPending}
                    onChange={(e) => handleSelectStatus(e.target.value as TicketStatus)}
                    className="rounded-xl border bg-background px-3 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="open">Open</option>
                    <option value="pending">Pending</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border bg-muted/20 p-3 text-xs flex items-center justify-between">
            <span className="text-muted-foreground">
              Current Assigned Staff:{' '}
              <strong className="text-foreground">{ticket.assigned_to_admin?.name ?? 'Unassigned'}</strong>
            </span>
            <span className="text-muted-foreground">Updated: {formatDateTime(ticket.updated_at)}</span>
          </div>
        </div>
      )}

      {/* Message Thread */}
      {ticket && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-foreground">Conversation Message Thread</h2>

          {ticket.messages.length === 0 ? (
            <p className="text-xs text-muted-foreground italic py-4 text-center border rounded-xl">
              No messages loaded yet — post a reply below to view the latest conversation history.
            </p>
          ) : (
            <div className="space-y-4">
              {ticket.messages.map((msg) => {
                const isAdmin = !!msg.author_admin;
                const sender = msg.author_admin ?? msg.author_user;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col rounded-2xl border p-4 shadow-xs text-xs space-y-2 ${
                      isAdmin ? 'bg-primary/5 border-primary/20 ml-6 md:ml-12' : 'bg-card mr-6 md:mr-12'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {isAdmin ? (
                          <Badge variant="primary" className="gap-1">
                            <ShieldCheck className="h-3 w-3" /> Admin Support
                          </Badge>
                        ) : (
                          <Badge variant="outline">Advertiser User</Badge>
                        )}
                        <span className="font-semibold text-foreground">{sender?.name}</span>
                      </div>
                      <span className="text-[11px] text-muted-foreground">{formatDateTime(msg.created_at)}</span>
                    </div>
                    <p className="text-foreground leading-relaxed whitespace-pre-line">{msg.body}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Reply Composer */}
      {canManage && (!ticket || ticket.status !== 'closed') && (
        <form onSubmit={handleSendReply} className="rounded-2xl border bg-card p-4 shadow-xs space-y-3">
          <label className="block text-xs font-semibold text-foreground">
            Add Official Support Response
          </label>
          <textarea
            rows={4}
            value={replyMessage}
            onChange={(e) => setReplyMessage(e.target.value)}
            placeholder="Type your official support response to the advertiser..."
            required
            className="w-full rounded-xl border bg-background p-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <div className="flex justify-end">
            <Button type="submit" disabled={addTicketMessage.isPending} className="gap-2">
              <Send className="h-4 w-4" /> {addTicketMessage.isPending ? 'Sending...' : 'Send Ticket Reply'}
            </Button>
          </div>
        </form>
      )}

      {ticket?.status === 'closed' && (
        <p className="text-xs text-muted-foreground italic text-center py-2 border rounded-xl">
          This support ticket is closed. Re-open its status to send additional replies.
        </p>
      )}

      {/* Status Confirmation Modal */}
      {pendingStatusChange && (
        <ConfirmModal
          isOpen={!!pendingStatusChange}
          onClose={() => setPendingStatusChange(null)}
          onConfirm={() => handleExecuteStatusChange(pendingStatusChange)}
          title={`Mark Ticket as ${pendingStatusChange === 'resolved' ? 'Resolved' : 'Closed'}`}
          description={`Are you sure you want to change the status of this ticket to "${pendingStatusChange}"?`}
          variant={pendingStatusChange === 'closed' ? 'warning' : 'info'}
          confirmText={`Confirm ${pendingStatusChange === 'resolved' ? 'Resolution' : 'Close Ticket'}`}
        />
      )}
    </div>
  );
}
