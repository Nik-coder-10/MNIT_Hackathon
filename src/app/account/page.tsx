'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Bell, MapPin, Pencil, Trash2 } from 'lucide-react';
import { api } from '@/lib/api-client';
import { formatDate } from '@/lib/format';
import { AccountNav, PageShell } from '@/components/layout';
import { Button, Card, ErrorBanner, Input, Label, PageHeader, Spinner, SuccessBanner } from '@/components/ui';
import { useAuth } from '@/components/providers';

interface Address {
  id: string;
  label?: string | null;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

interface Profile { id: string; name: string; email: string; phone?: string | null; createdAt: string; role: { name: string } }
interface AppNotification { id: string; title: string; body: string; type: string; isRead: boolean; link?: string | null; createdAt: string }

const emptyForm = { label: '', fullName: '', phone: '', line1: '', line2: '', city: '', state: '', postalCode: '', country: 'India', isDefault: false };

export default function AccountPage() {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function load() {
    try {
      const [p, a, n] = await Promise.all([
        api<Profile>('/api/users/me'),
        api<Address[]>('/api/addresses'),
        api<AppNotification[]>('/api/notifications'),
      ]);
      setProfile(p);
      setName(p.name);
      setPhone(p.phone ?? '');
      setAddresses(a);
      setNotifications(n);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load account');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setError(''); setSuccess('');
    try {
      await api('/api/users/me', { method: 'PATCH', body: JSON.stringify({ name, phone: phone || undefined }) });
      await refreshUser();
      setSuccess('Profile updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update profile');
    }
  }

  async function saveAddress(e: FormEvent) {
    e.preventDefault();
    setError(''); setSuccess('');
    const payload = { ...form, label: form.label || undefined, line2: form.line2 || undefined };
    try {
      if (editingId) {
        await api(`/api/addresses/${editingId}`, { method: 'PATCH', body: JSON.stringify(payload) });
        setSuccess('Address updated.');
      } else {
        await api('/api/addresses', { method: 'POST', body: JSON.stringify(payload) });
        setSuccess('Address added.');
      }
      setForm(emptyForm);
      setEditingId(null);
      void load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save address');
    }
  }

  async function deleteAddress(id: string) {
    try {
      await api(`/api/addresses/${id}`, { method: 'DELETE' });
      void load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete address');
    }
  }

  async function markRead(id: string) {
    try {
      await api(`/api/notifications/${id}`, { method: 'PATCH', body: JSON.stringify({ isRead: true }) });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    } catch {
      // non-critical
    }
  }

  if (loading) return <PageShell><Spinner /></PageShell>;

  const unread = notifications.filter((n) => !n.isRead).length;

  return (
    <PageShell>
      <PageHeader title={`Hello, ${user?.name.split(' ')[0] ?? 'there'}`} subtitle={profile ? `${profile.email} · Member since ${formatDate(profile.createdAt)} · ${profile.role.name}` : undefined} />
      <AccountNav />
      <div className="mt-6 space-y-6">
        {error ? <ErrorBanner message={error} /> : null}
        {success ? <SuccessBanner message={success} /> : null}

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5">
            <h2 className="font-semibold text-ink">Profile</h2>
            <form onSubmit={saveProfile} className="mt-3 space-y-3">
              <div><Label htmlFor="acc-name">Full name</Label><Input id="acc-name" required value={name} onChange={(e) => setName(e.target.value)} /></div>
              <div><Label htmlFor="acc-phone">Phone</Label><Input id="acc-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="9876543210" /></div>
              <Button type="submit">Save profile</Button>
            </form>
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-semibold text-ink"><Bell className="h-4 w-4 text-brand-600" /> Notifications {unread ? <span className="rounded-full bg-brand-600 px-2 py-0.5 text-xs text-white">{unread} unread</span> : null}</h2>
            {notifications.length === 0 ? (
              <p className="mt-3 text-sm text-gray-500">No notifications yet. Order, refund and support updates will appear here.</p>
            ) : (
              <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
                {notifications.map((n) => (
                  <li key={n.id} className={`rounded-md border p-3 text-sm ${n.isRead ? 'border-gray-200 bg-white' : 'border-brand-200 bg-brand-50'}`}>
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium text-ink">{n.title}</p>
                      {!n.isRead ? <button className="text-xs font-medium text-brand-700 hover:underline" onClick={() => void markRead(n.id)}>Mark read</button> : null}
                    </div>
                    <p className="text-gray-600">{n.body}</p>
                    <p className="mt-1 text-xs text-gray-400">{formatDate(n.createdAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <Card className="p-5">
          <h2 className="flex items-center gap-2 font-semibold text-ink"><MapPin className="h-4 w-4 text-brand-600" /> Saved addresses</h2>
          {addresses.length ? (
            <ul className="mt-3 grid gap-3 md:grid-cols-2">
              {addresses.map((a) => (
                <li key={a.id} className="rounded-md border border-gray-200 p-3 text-sm">
                  <p className="font-semibold">{a.fullName} {a.isDefault ? <span className="ml-1 rounded bg-green-100 px-1.5 py-0.5 text-[11px] text-green-800">Default</span> : null}</p>
                  <p className="text-gray-600">{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{a.city}, {a.state} — {a.postalCode}<br />{a.country} · {a.phone}</p>
                  <div className="mt-2 flex gap-3">
                    <button className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline" onClick={() => { setEditingId(a.id); setForm({ label: a.label ?? '', fullName: a.fullName, phone: a.phone, line1: a.line1, line2: a.line2 ?? '', city: a.city, state: a.state, postalCode: a.postalCode, country: a.country, isDefault: a.isDefault }); }}>
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button className="inline-flex items-center gap-1 font-medium text-red-600 hover:underline" onClick={() => void deleteAddress(a.id)}>
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-gray-500">No saved addresses yet. Add one below — you will need it at checkout.</p>
          )}

          <form onSubmit={saveAddress} className="mt-5 grid gap-3 border-t border-gray-100 pt-4 sm:grid-cols-2">
            <p className="text-sm font-semibold text-ink sm:col-span-2">{editingId ? 'Edit address' : 'Add a new address'}</p>
            <div><Label htmlFor="addr-label">Label (optional)</Label><Input id="addr-label" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="Home" /></div>
            <div><Label htmlFor="addr-name">Full name *</Label><Input id="addr-name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
            <div><Label htmlFor="addr-phone">Phone *</Label><Input id="addr-phone" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div><Label htmlFor="addr-city">City *</Label><Input id="addr-city" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
            <div className="sm:col-span-2"><Label htmlFor="addr-line1">Address line 1 *</Label><Input id="addr-line1" required value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} /></div>
            <div className="sm:col-span-2"><Label htmlFor="addr-line2">Address line 2</Label><Input id="addr-line2" value={form.line2} onChange={(e) => setForm({ ...form, line2: e.target.value })} /></div>
            <div><Label htmlFor="addr-state">State *</Label><Input id="addr-state" required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></div>
            <div><Label htmlFor="addr-pin">PIN code *</Label><Input id="addr-pin" required value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} /></div>
            <div><Label htmlFor="addr-country">Country</Label><Input id="addr-country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} className="accent-brand-600" /> Set as default address</label>
            <div className="flex gap-2 sm:col-span-2">
              <Button type="submit">{editingId ? 'Update address' : 'Add address'}</Button>
              {editingId ? <Button type="button" variant="outline" onClick={() => { setEditingId(null); setForm(emptyForm); }}>Cancel edit</Button> : null}
            </div>
          </form>
        </Card>
      </div>
    </PageShell>
  );
}
