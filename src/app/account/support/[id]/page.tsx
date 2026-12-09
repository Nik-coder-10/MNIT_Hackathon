'use client';

import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Send } from 'lucide-react';
import { api } from '@/lib/api-client';
import { formatDate, titleCaseStatus } from '@/lib/format';
import { AccountNav, PageShell } from '@/components/layout';
import { Badge, Button, Card, PageHeader, Spinner, statusTone } from '@/components/ui';
import { useAuth } from '@/components/providers';

interface Message {
  id: string;
  senderId: string;
  senderType: 'CUSTOMER' | 'AGENT';
  body: string;
  createdAt: string;
}

interface TicketDetail {
  id: string;
  ticketNumber: string;
  subject: string;
  description: string;
  status: string;
  messages: Message[];
  assignedTo?: { id: string; name: string } | null;
}

export default function TicketThreadPage() {
  const params = useParams();
  const ticketId = String(params.id ?? '');
  const { user } = useAuth();
  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const data = await api<TicketDetail>(`/api/support/tickets/${ticketId}`);
      setTicket(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load ticket');
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    void load();
    // Polling refresh (no WebSockets needed for this scale).
    const t = setInterval(() => void load(), 6000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [ticket?.messages.length]);

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setSending(true);
    setError('');
    try {
      await api(`/api/support/tickets/${ticketId}/messages`, { method: 'POST', body: JSON.stringify({ body: body.trim() }) });
      setBody('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send message');
    } finally {
      setSending(false);
    }
  }

  if (loading) return <PageShell><Spinner label="Loading conversation…" /></PageShell>;
  if (!ticket) {
    return (
      <PageShell>
        <PageHeader title="Ticket not found" />
        <p className="text-sm text-red-600">{error || 'This ticket could not be found.'} <Link href="/account/support" className="text-brand-700 underline">Back to support</Link></p>
      </PageShell>
    );
  }

  const closed = ticket.status === 'RESOLVED' || ticket.status === 'CLOSED';

  return (
    <PageShell>
      <PageHeader title={`${ticket.ticketNumber} · ${ticket.subject}`} subtitle={ticket.assignedTo ? `Assigned to ${ticket.assignedTo.name}` : 'Waiting for a support agent to pick this up'} />
      <AccountNav />
      <Card className="mt-6 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-4 py-3">
          <Badge tone={statusTone(ticket.status)}>{titleCaseStatus(ticket.status)}</Badge>
          {closed ? <span className="text-xs text-gray-400">This ticket is {ticket.status.toLowerCase()} — messaging is disabled.</span> : <span className="text-xs text-gray-400">Messages refresh automatically</span>}
        </div>

        <div className="max-h-[55vh] space-y-3 overflow-y-auto bg-gray-50 px-4 py-4">
          {ticket.messages.map((m) => {
            const mine = user ? m.senderId === user.id : m.senderType === 'CUSTOMER';
            return (
              <div key={m.id} className={mine ? 'ml-auto w-fit max-w-[85%]' : 'mr-auto w-fit max-w-[85%]'}>
                <div className={mine ? 'rounded-2xl rounded-br-sm bg-brand-600 px-3.5 py-2.5 text-sm text-white' : 'rounded-2xl rounded-bl-sm bg-white px-3.5 py-2.5 text-sm text-ink shadow-card'}>
                  <p className="whitespace-pre-wrap">{m.body}</p>
                </div>
                <p className={`mt-1 text-[11px] text-gray-400 ${mine ? 'text-right' : ''}`}>
                  {m.senderType === 'AGENT' ? 'Support team' : 'You'} · {formatDate(m.createdAt)}
                </p>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {error ? <p className="border-t border-red-100 bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p> : null}

        {!closed ? (
          <form onSubmit={send} className="flex gap-2 border-t border-gray-200 p-3">
            <label htmlFor="ticket-reply" className="sr-only">Your reply</label>
            <input
              id="ticket-reply"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write a reply…"
              className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
              maxLength={3000}
            />
            <Button type="submit" disabled={sending || !body.trim()}><Send className="h-4 w-4" /> Send</Button>
          </form>
        ) : null}
      </Card>
    </PageShell>
  );
}
