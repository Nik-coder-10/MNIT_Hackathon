'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api-client';
import { formatDate, titleCaseStatus } from '@/lib/format';
import { AccountNav, PageShell } from '@/components/layout';
import { Badge, Button, Card, EmptyState, ErrorBanner, Label, PageHeader, Select, Spinner, SuccessBanner, Textarea, statusTone } from '@/components/ui';

interface Complaint {
  id: string;
  complaintNumber: string;
  category: string;
  description: string;
  status: string;
  orderId?: string | null;
  createdAt: string;
}

const CATEGORIES = ['DAMAGED_PRODUCT', 'WRONG_PRODUCT_DELIVERED', 'MISSING_ITEM', 'LATE_DELIVERY', 'QUALITY_ISSUE', 'PAYMENT_ISSUE', 'OTHER'];

export default function ComplaintsPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('DAMAGED_PRODUCT');
  const [description, setDescription] = useState('');
  const [orderId, setOrderId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      setComplaints(await api<Complaint[]>('/api/complaints'));
    } catch {
      setComplaints([]);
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
    setSuccess('');
    try {
      await api('/api/complaints', {
        method: 'POST',
        body: JSON.stringify({ category, description, ...(orderId.trim() ? { orderId: orderId.trim() } : {}) }),
      });
      setSuccess('Complaint registered. Our support team will pick this up.');
      setDescription('');
      setOrderId('');
      void load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not register complaint');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell>
      <PageHeader title="Service complaints" subtitle="Damaged item? Wrong product? Tell us and we will make it right." />
      <AccountNav />
      <div className="mt-6 grid gap-6 lg:grid-cols-[380px_1fr]">
        <Card className="h-fit p-5">
          <h2 className="font-semibold text-ink">Register a complaint</h2>
          {error ? <div className="mt-3"><ErrorBanner message={error} /></div> : null}
          {success ? <div className="mt-3"><SuccessBanner message={success} /></div> : null}
          <form onSubmit={submit} className="mt-3 space-y-3">
            <div>
              <Label htmlFor="cmp-category">Category</Label>
              <Select id="cmp-category" value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{titleCaseStatus(c)}</option>)}
              </Select>
            </div>
            <div>
              <Label htmlFor="cmp-order">Order ID (optional)</Label>
              <input id="cmp-order" value={orderId} onChange={(e) => setOrderId(e.target.value)} placeholder="Order UUID from My Orders" className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand-500" />
              <p className="mt-1 text-xs text-gray-400">Tip: open the order in My Orders and use “Report a problem” to link it automatically.</p>
            </div>
            <div><Label htmlFor="cmp-desc">Describe the issue *</Label><Textarea id="cmp-desc" rows={4} required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What happened?" /></div>
            <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Submitting…' : 'Submit complaint'}</Button>
          </form>
        </Card>

        <div>
          {loading ? (
            <Spinner label="Loading complaints…" />
          ) : complaints.length === 0 ? (
            <EmptyState title="No complaints" body="Your registered complaints and their statuses will appear here." />
          ) : (
            <ul className="space-y-3">
              {complaints.map((c) => (
                <li key={c.id} className="rounded-lg border border-gray-200 bg-white p-4 shadow-card">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-ink">{c.complaintNumber} <span className="ml-1 text-sm font-normal text-gray-500">{titleCaseStatus(c.category)}</span></p>
                    <Badge tone={statusTone(c.status)}>{titleCaseStatus(c.status)}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-gray-600">{c.description}</p>
                  <p className="mt-1 text-xs text-gray-400">
                    {formatDate(c.createdAt)}
                    {c.orderId ? <> · <Link href={`/account/orders/${c.orderId}`} className="text-brand-700 hover:underline">View order</Link></> : null}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </PageShell>
  );
}
