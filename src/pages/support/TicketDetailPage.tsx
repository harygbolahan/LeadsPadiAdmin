import React, { useState } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { ArrowLeft, Send, UserCheck, ShieldCheck, AlertTriangle, MessageSquare, Clock, User, Lock } from 'lucide-react';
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
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Back Navigation */}
      <div>
        <Link
          to="/admin/support-tickets"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-primary transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Support Tickets Directory
        </Link>
      </div>

      {actionError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {!ticket && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 flex items-start gap-3 text-xs text-amber-700 dark:text-amber-300">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <strong className="block font-bold">Ticket Context Notice</strong>
            <span>Send a response below to view or refresh the full historical message thread.</span>
          </div>
        </div>
      )}

      {/* Ticket Banner Header */}
      {ticket && (
        <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={ticket.priority === 'urgent' ? 'destructive' : ticket.priority === 'high' ? 'warning' : 'primary'}
                  className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md"
                >
                  {ticket.priority} Priority
                </Badge>
                <Badge className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 bg-muted text-foreground border border-border rounded-md">
                  Status: {ticket.status}
                </Badge>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-foreground tracking-tight leading-snug">{ticket.subject}</h1>
              <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground font-medium pt-0.5">
                <span>Ticket ID: <code className="font-mono font-bold text-foreground bg-muted px-1.5 py-0.5 rounded">{ticket.id}</code></span>
                <span>Opened by: <strong className="text-foreground">{ticket.opened_by?.name ?? 'Advertiser User'}</strong></span>
                <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-primary" /> Updated {formatDateTime(ticket.updated_at)}</span>
              </div>
            </div>

            {canManage && (
              <div className="flex flex-wrap items-center gap-3 border-t lg:border-t-0 pt-4 lg:pt-0 shrink-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Assignee:</span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={assignTicket.isPending}
                    onClick={handleAssignToMe}
                    className="h-9 text-xs font-bold gap-1.5 shadow-xs hover:border-primary"
                  >
                    <UserCheck className="h-4 w-4 text-primary" />
                    Assign to Me
                  </Button>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Status:</span>
                  <select
                    value={ticket.status}
                    disabled={updateTicketStatus.isPending}
                    onChange={(e) => handleSelectStatus(e.target.value as TicketStatus)}
                    className="rounded-xl border border-input bg-background px-3 py-2 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-colors"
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

          <div className="rounded-xl border border-border/80 bg-muted/30 p-3 text-xs flex flex-wrap items-center justify-between gap-2 font-medium">
            <span className="text-muted-foreground">
              Assigned Staff:{' '}
              <strong className="text-foreground font-bold">{ticket.assigned_to_admin?.name ?? 'Unassigned'}</strong>
            </span>
            <span className="text-muted-foreground">
              Total Messages: <strong className="text-foreground font-bold">{ticket.messages.length}</strong>
            </span>
          </div>
        </div>
      )}

      {/* Message Thread */}
      {ticket && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-primary" /> Conversation History
            </h2>
            <span className="text-xs text-muted-foreground font-medium">{ticket.messages.length} message{ticket.messages.length === 1 ? '' : 's'}</span>
          </div>

          {ticket.messages.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-8 text-center text-xs text-muted-foreground space-y-1">
              <p className="font-bold text-foreground">No conversation items loaded.</p>
              <p>Type an official support response below to send a reply to the user.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {ticket.messages.map((msg) => {
                const isAdmin = !!msg.author_admin;
                const sender = msg.author_admin ?? msg.author_user;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col rounded-2xl border p-5 shadow-xs text-xs space-y-3 transition-all ${
                      isAdmin
                        ? 'bg-primary/5 border-primary/20 ml-4 md:ml-10'
                        : 'bg-card border-border mr-4 md:mr-10'
                    }`}
                  >
                    <div className="flex items-center justify-between border-b border-border/50 pb-2.5">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                            isAdmin ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'
                          }`}
                        >
                          {sender?.name ? sender.name.charAt(0).toUpperCase() : <User className="w-3.5 h-3.5" />}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-foreground text-xs">{sender?.name ?? 'User'}</span>
                            {isAdmin ? (
                              <Badge className="bg-primary/10 text-primary text-[10px] font-bold border border-primary/20 px-2 py-0.2">
                                <ShieldCheck className="h-3 w-3 mr-1" /> Official Staff Reply
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-[10px] font-bold">
                                Advertiser
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] text-muted-foreground font-medium">{formatDateTime(msg.created_at)}</span>
                    </div>

                    <p className="text-foreground leading-relaxed whitespace-pre-line text-xs font-medium">{msg.body}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Reply Composer */}
      {canManage && (!ticket || ticket.status !== 'closed') && (
        <form onSubmit={handleSendReply} className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-2.5">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Send className="h-4 w-4 text-primary" /> Post Official Support Reply
            </h3>
            <span className="text-[11px] text-muted-foreground font-medium">Visible to advertiser user</span>
          </div>

          <textarea
            rows={4}
            value={replyMessage}
            onChange={(e) => setReplyMessage(e.target.value)}
            placeholder="Type your official support response to the advertiser..."
            required
            className="w-full rounded-xl border border-input bg-background p-3.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/40 transition-colors resize-none"
          />

          <div className="flex items-center justify-end gap-3 pt-1">
            <Button type="submit" disabled={addTicketMessage.isPending} className="gap-2 font-bold px-6 h-10 shadow-sm">
              <Send className="h-4 w-4" />
              {addTicketMessage.isPending ? 'Sending Reply...' : 'Send Ticket Reply'}
            </Button>
          </div>
        </form>
      )}

      {ticket?.status === 'closed' && (
        <div className="rounded-2xl border border-border bg-muted/40 p-6 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
          <Lock className="w-4 h-4 text-muted-foreground" />
          <span>This support ticket is closed. Re-open its status in the toolbar above to post additional replies.</span>
        </div>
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

