'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Megaphone, Send } from 'lucide-react';
import { api } from '@/lib/api-client';
import { formatDate } from '@/lib/format';
import { Button, Card, ErrorBanner, Input, Label, PageHeader, Spinner, SuccessBanner, Textarea } from '@/components/ui';
import { useAuth } from '@/components/providers';

interface TeamMessage {
  id: string;
  type: 'MESSAGE' | 'ANNOUNCEMENT';
  title?: string | null;
  body: string;
  createdAt: string;
  sender: { id: string; name: string; role?: { name: string } };
  readByUserIds?: string[];
}

export default function AdminTeamPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const [messages, setMessages] = useState<TeamMessage[]>([]);
  const [announcements, setAnnouncements] = useState<TeamMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [m, a] = await Promise.all([
        api<TeamMessage[]>('/api/team/messages'),
        api<TeamMessage[]>('/api/team/announcements'),
      ]);
      setMessages(m);
      setAnnouncements(a);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load team communication');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function postMessage(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await api('/api/team/messages', { method: 'POST', body: JSON.stringify({ body: msgBody }) });
      setMsgBody('');
      setSuccess('Team message posted.');
      void load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not post message');
    } finally {
      setBusy(false);
    }
  }

  async function postAnnouncement(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await api('/api/admin/team/announcements', { method: 'POST', body: JSON.stringify({ title: annTitle, body: annBody }) });
      setAnnTitle('');
      setAnnBody('');
      setSuccess('Announcement posted.');
      void load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not post announcement');
    } finally {
      setBusy(false);
    }
  }

  async function markAllRead() {
    try {
      await api('/api/team/messages', { method: 'PATCH', body: JSON.stringify({}) });
      setSuccess('All team messages marked as read.');
      void load();
    } catch {
      setError('Could not mark messages as read');
    }
  }

  if (loading) return <Spinner label="Loading team communication…" />;

  const unreadCount = user ? messages.filter((m) => !(m.readByUserIds ?? []).includes(user.id)).length : 0;

  return (
    <div>
      <PageHeader title="Team communication" subtitle="Internal message board and announcements — never visible to customers." />
      {error ? <div className="mb-4"><ErrorBanner message={error} /></div> : null}
      {success ? <div className="mb-4"><SuccessBanner message={success} /></div> : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-semibold text-ink"><Megaphone className="h-4 w-4 text-brand-600" /> Announcements</h2>
            {announcements.length === 0 ? (
              <p className="mt-3 text-sm text-gray-500">No announcements yet.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {announcements.map((a) => (
                  <li key={a.id} className="rounded-md border border-brand-100 bg-brand-50 p-3 text-sm">
                    <p className="font-semibold text-ink">{a.title ?? 'Announcement'}</p>
                    <p className="text-gray-700">{a.body}</p>
                    <p className="mt-1 text-xs text-gray-500">{a.sender.name} · {formatDate(a.createdAt)}</p>
                  </li>
                ))}
              </ul>
            )}
            {isAdmin ? (
              <form onSubmit={postAnnouncement} className="mt-4 space-y-3 border-t border-gray-100 pt-4">
                <div><Label htmlFor="ann-title">Title *</Label><Input id="ann-title" required value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} /></div>
                <div><Label htmlFor="ann-body">Announcement *</Label><Textarea id="ann-body" rows={3} required value={annBody} onChange={(e) => setAnnBody(e.target.value)} /></div>
                <Button type="submit" disabled={busy}><Megaphone className="h-4 w-4" /> Post announcement</Button>
              </form>
            ) : (
              <p className="mt-3 text-xs text-gray-400">Only admins can post announcements.</p>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="font-semibold text-ink">Post a team message</h2>
            <form onSubmit={postMessage} className="mt-3 space-y-3">
              <div><Label htmlFor="team-msg">Message</Label><Textarea id="team-msg" rows={3} required value={msgBody} onChange={(e) => setMsgBody(e.target.value)} placeholder="e.g. Refund #SV-REF-… needs a second look today." /></div>
              <div className="flex gap-2">
                <Button type="submit" disabled={busy}><Send className="h-4 w-4" /> Post message</Button>
                <Button type="button" variant="outline" onClick={() => void markAllRead()}>Mark all read{unreadCount ? ` (${unreadCount} unread)` : ''}</Button>
              </div>
            </form>
          </Card>
        </div>

        <Card className="p-5">
          <h2 className="font-semibold text-ink">Team message board</h2>
          {messages.length === 0 ? (
            <p className="mt-3 text-sm text-gray-500">No team messages yet. Start the conversation!</p>
          ) : (
            <ul className="mt-3 max-h-[560px] space-y-2 overflow-y-auto pr-1">
              {messages.map((m) => {
                const read = user ? (m.readByUserIds ?? []).includes(user.id) : true;
                return (
                  <li key={m.id} className={`rounded-md border p-3 text-sm ${read ? 'border-gray-200 bg-white' : 'border-amber-200 bg-amber-50'}`}>
                    <p className="text-gray-700">{m.body}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      {m.sender.name}{m.sender.role ? ` (${m.sender.role.name})` : ''} · {formatDate(m.createdAt)} · {read ? 'Read' : 'Unread'}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
