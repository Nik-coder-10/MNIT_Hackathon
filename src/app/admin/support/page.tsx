'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { api, apiWithMeta } from '@/lib/api-client';
import { formatDate, titleCaseStatus } from '@/lib/format';
import { Badge, Button, Card, ErrorBanner, Label, PageHeader, Select, Spinner, SuccessBanner, statusTone } from '@/components/ui';
import { useAuth } from '@/components/providers';

interface TicketListItem {
  id: string;
  ticketNumber: string;
  subject: string;
  status: string;
  user?: { name: string; email: string } | null;
  assignedTo?: { name: string } | null;
  createdAt: string;
  _count?: { messages: number };
}

interface Message { id: string; senderId: string; senderType: 'CUSTOMER' | 'AGENT'; body: string; createdAt: string }
interface TicketDetail extends TicketListItem {
  description: string;
  assignedToId?: string | null;
  messages: Message[];
}
interface Staff { id: string; name: string; role: { name: string } }

const STATUSES = ['OPEN', 'IN_PROGRESS', 'WAITING_FOR_CUSTOMER', 'RESOLVED', 'CLOSED'];

export default function AdminSupportPage() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState<TicketListItem[]>([]);
  const [selected, setSelected] = useState<TicketDetail | null>(null);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [reply, setReply] = useState('');
  const [statusDraft, setStatusDraft] = useState('');
  const [assignee, setAssignee] = useState('');
  const [sending, setSending] = useState(false);

  const loadList = useCallback(async () => {
    const sp = new URLSearchParams({ limit: '50' });
    if (filter) sp.set('status', filter);
    try {
      const { data } = await apiWithMeta<TicketListItem[]>(`/api/admin/support/tickets?${sp.toString()}`);
      setTickets(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load tickets');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void loadList();
    api<Staff[]>('/api/admin/staff').then(setStaff).catch(() => setStaff([]));
  }, [loadList]);

  async function openTicket(id: string) {
    setError('');
    try {
      const t = await api<TicketDetail>(`/api/support/tickets/${id}`);
      setSelected(t);
      setStatusDraft(t.status);
      setAssignee(t.assignedToId ?? '');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not open ticket');
    }
  }

  async function sendReply(e: FormEvent) {
    e.preventDefault();
    if (!selected || !reply.trim()) return;
    setSending(true);
    setError('');
    try {
      await api(`/api/support/tickets/${selected.id}/messages`, { method: 'POST', body: JSON.stringify({ body: reply.trim() }) });
      setReply('');
      await openTicket(selected.id);
      void loadList();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send reply');
    } finally {
      setSending(false);
    }
  }

  async function saveAssignment() {
    if (!selected) return;
    setError('');
    setSuccess('');
    try {
      await api(`/api/admin/support/tickets/${selected.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: statusDraft || undefined, assignedToId: assignee || null }),
      });
      setSuccess('Ticket updated.');
      await openTicket(selected.id);
      void loadList();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update ticket');
    }
  }

  return (
    <div>
      <PageHeader title="Support tickets" subtitle="Reply to customers, assign tickets and resolve them." />
      {error ? <div className="mb-4"><ErrorBanner message={error} /></div> : null}
      {success ? <div className="mb-4"><SuccessBanner message={success} /></div> : null}

      <div className="mb-4 max-w-xs">
        <Label htmlFor="as-filter">Filter by status</Label>
        <Select id="as-filter" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{titleCaseStatus(s)}</option>)}
        </Select>
      </div>

      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <div>
          {loading ? (
            <Spinner label="Loading tickets…" />
          ) : tickets.length === 0 ? (
            <p className="rounded-lg border border-dashed border-gray-300 bg-white px-4 py-10 text-center text-sm text-gray-500">No tickets match.</p>
          ) : (
            <ul className="space-y-2">
              {tickets.map((t) => (
                <li key={t.id}>
                  <button
                    onClick={() => void openTicket(t.id)}
                    className={`w-full rounded-lg border bg-white p-3 text-left shadow-card ${selected?.id === t.id ? 'border-brand-600' : 'border-gray-200 hover:border-gray-300'}`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-ink">{t.ticketNumber} · {t.subject}</span>
                      <Badge tone={statusTone(t.status)}>{titleCaseStatus(t.status)}</Badge>
                    </span>
                    <span className="mt-1 block text-xs text-gray-500">
                      {t.user?.name ?? 'Customer'} · {t._count?.messages ?? 0} messages · {formatDate(t.createdAt)}
                      {t.assignedTo ? ` · ${t.assignedTo.name}` : ''}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          {!selected ? (
            <p className="rounded-lg border border-dashed border-gray-300 bg-white px-4 py-16 text-center text-sm text-gray-500">Select a ticket to view the conversation.</p>
          ) : (
            <Card className="overflow-hidden">
              <div className="border-b border-gray-100 px-4 py-3">
                <p className="font-semibold text-ink">{selected.ticketNumber} · {selected.subject}</p>
                <p className="text-xs text-gray-500">
                  {selected.user ? `${selected.user.name} (${selected.user.email})` : 'Customer'}
                  {selected.assignedTo ? ` · assigned to ${selected.assignedTo.name}` : ' · unassigned'}
                </p>
              </div>

              <div className="max-h-[50vh] space-y-3 overflow-y-auto bg-gray-50 px-4 py-4">
                {selected.messages.map((m) => {
                  const mine = user ? m.senderId === user.id : m.senderType === 'AGENT';
                  return (
                    <div key={m.id} className={mine ? 'ml-auto w-fit max-w-[85%]' : 'mr-auto w-fit max-w-[85%]'}>
                      <div className={mine ? 'rounded-2xl rounded-br-sm bg-gray-900 px-3.5 py-2.5 text-sm text-white' : 'rounded-2xl rounded-bl-sm bg-white px-3.5 py-2.5 text-sm text-ink shadow-card'}>
                        <p className="whitespace-pre-wrap">{m.body}</p>
                      </div>
                      <p className={`mt-1 text-[11px] text-gray-400 ${mine ? 'text-right' : ''}`}>{m.senderType === 'AGENT' ? 'Support team' : 'Customer'} · {formatDate(m.createdAt)}</p>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={sendReply} className="flex gap-2 border-t border-gray-200 p-3">
                <label htmlFor="admin-reply" className="sr-only">Reply to customer</label>
                <input id="admin-reply" value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Reply to customer…" className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand-500" maxLength={3000} />
                <Button type="submit" disabled={sending || !reply.trim()}><Send className="h-4 w-4" /> Send</Button>
              </form>

              <div className="grid gap-2 border-t border-gray-100 p-3 sm:grid-cols-[1fr_1fr_auto]">
                <div>
                  <Label htmlFor="as-status">Status</Label>
                  <Select id="as-status" value={statusDraft} onChange={(e) => setStatusDraft(e.target.value)}>
                    {STATUSES.map((s) => <option key={s} value={s}>{titleCaseStatus(s)}</option>)}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="as-assignee">Assign to</Label>
                  <Select id="as-assignee" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
                    <option value="">Unassigned</option>
                    {staff.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.role.name})</option>)}
                  </Select>
                </div>
                <div className="flex items-end"><Button variant="dark" onClick={() => void saveAssignment()}>Save</Button></div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
