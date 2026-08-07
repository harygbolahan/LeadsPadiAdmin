import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Send, UserCheck, ShieldCheck } from 'lucide-react';
import { useAdminStore } from '@/stores/useAdminStore';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/formatters';

export function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const supportTickets = useAdminStore((s) => s.supportTickets);
  const currentAdmin = useAdminStore((s) => s.currentAdmin);
  const assignTicket = useAdminStore((s) => s.assignTicket);
  const updateTicketStatus = useAdminStore((s) => s.updateTicketStatus);
  const addTicketMessage = useAdminStore((s) => s.addTicketMessage);
  const canManage = useAdminPermission('support.manage');

  const ticket = supportTickets.find((t) => t.id === id) || supportTickets[0];

  const [replyMessage, setReplyMessage] = useState('');

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyMessage.trim()) return;
    addTicketMessage(ticket.id, replyMessage.trim());
    setReplyMessage('');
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

      {/* Ticket Header & Assignment Controls */}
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
              Ticket ID: <code className="font-mono">{ticket.id}</code> • Organization: {ticket.organization_name}
            </p>
          </div>

          {canManage && (
            <div className="flex flex-wrap items-center gap-3 border-t md:border-t-0 pt-4 md:pt-0">
              {/* Assign Dropdown */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground font-medium">Assign:</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    currentAdmin && assignTicket(ticket.id, currentAdmin.id, currentAdmin.name)
                  }
                  className="h-8 text-xs gap-1"
                >
                  <UserCheck className="h-3.5 w-3.5 text-primary" />
                  Assign to Me
                </Button>
              </div>

              {/* Status Select */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground font-medium">Status:</span>
                <select
                  value={ticket.status}
                  onChange={(e) => updateTicketStatus(ticket.id, e.target.value as any)}
                  className="rounded-lg border bg-background px-3 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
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
            Current Assigned Admin:{' '}
            <strong className="text-foreground">
              {ticket.assigned_admin_name || 'Unassigned'}
            </strong>
          </span>
          <span className="text-muted-foreground">Updated: {formatDateTime(ticket.updated_at)}</span>
        </div>
      </div>

      {/* Message Thread */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-foreground">Conversation Message Thread</h2>

        <div className="space-y-4">
          {ticket.messages.map((msg) => {
            const isAdmin = msg.sender_type === 'admin';
            return (
              <div
                key={msg.id}
                className={`flex flex-col rounded-2xl border p-4 shadow-xs text-xs space-y-2 ${
                  isAdmin
                    ? 'bg-primary/5 border-primary/20 ml-6 md:ml-12'
                    : 'bg-card mr-6 md:mr-12'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {isAdmin ? (
                      <Badge variant="primary" className="gap-1">
                        <ShieldCheck className="h-3 w-3" /> Admin Staff
                      </Badge>
                    ) : (
                      <Badge variant="outline">Advertiser User</Badge>
                    )}
                    <span className="font-semibold text-foreground">{msg.sender_name}</span>
                  </div>
                  <span className="text-[11px] text-muted-foreground">{formatDateTime(msg.created_at)}</span>
                </div>
                <p className="text-foreground leading-relaxed whitespace-pre-line">{msg.content}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Reply Composer */}
      {canManage && (
        <form onSubmit={handleSendReply} className="rounded-2xl border bg-card p-4 shadow-xs space-y-3">
          <label className="block text-xs font-semibold text-foreground">
            Add Admin Response Reply
          </label>
          <textarea
            rows={4}
            value={replyMessage}
            onChange={(e) => setReplyMessage(e.target.value)}
            placeholder="Type your official admin support response..."
            required
            className="w-full rounded-xl border bg-background p-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <div className="flex justify-end">
            <Button type="submit" className="gap-2">
              <Send className="h-4 w-4" /> Send Ticket Reply
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
