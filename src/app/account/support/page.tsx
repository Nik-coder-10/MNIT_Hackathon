'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api-client';
import { formatDate, titleCaseStatus } from '@/lib/format';
import { AccountNav, PageShell } from '@/components/layout';
import { Badge, Button, Card, EmptyState, ErrorBanner, Input, Label, PageHeader, Spinner, Textarea, statusTone } from '@/components/ui';

interface Ticket {
  id: string;
  ticketNumber: string;
  subject: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export default function SupportPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      setTickets(await api<Ticket[]>('/api/support/tickets'));
    } catch {
      setTickets([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const ticket = await api<Ticket>('/api/support/tickets', { method: 'POST', body: JSON.stringify({ subject, description }) });
      setSubject('');
      setDescription('');
      await load();
      window.location.href = `/account/support/${ticket.id}`;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create ticket');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell>
      <PageHeader title="Customer support" subtitle="Create a ticket and message our support team directly." />
      <AccountNav />
      <div className="mt-6 grid gap-6 lg:grid-cols-[380px_1fr]">
        <Card className="h-fit p-5">
          <h2 className="font-semibold text-ink">New support ticket</h2>
          {error ? <div className="mt-3"><ErrorBanner message={error} /></div> : null}
          <form onSubmit={submit} className="mt-3 space-y-3">
            <div><Label htmlFor="t-subject">Subject *</Label><Input id="t-subject" required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Where is my refund?" /></div>
            <div><Label htmlFor="t-desc">Message *</Label><Textarea id="t-desc" rows={5} required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe your issue…" /></div>
            <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Creating…' : 'Create ticket'}</Button>
          </form>
        </Card>

        <div>
          {loading ? (
            <Spinner label="Loading tickets…" />
          ) : tickets.length === 0 ? (
            <EmptyState title="No support tickets yet" body="Create your first ticket using the form — a support agent will reply here." />
          ) : (
            <ul className="space-y-3">
              {tickets.map((t) => (
                <li key={t.id}>
                  <Link href={`/account/support/${t.id}`} className="block rounded-lg border border-gray-200 bg-white p-4 shadow-card hover:border-brand-300">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-ink">{t.ticketNumber} · {t.subject}</p>
                      <Badge tone={statusTone(t.status)}>{titleCaseStatus(t.status)}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-gray-400">Updated {formatDate(t.updatedAt)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </PageShell>
  );
}
