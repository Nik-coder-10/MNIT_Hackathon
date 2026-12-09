'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { api, apiWithMeta } from '@/lib/api-client';
import { formatCurrency, formatDate, titleCaseStatus } from '@/lib/format';
import { Badge, Button, ErrorBanner, Input, Label, PageHeader, Select, Spinner, SuccessBanner, statusTone } from '@/components/ui';
import { useAuth } from '@/components/providers';

interface Refund {
  id: string;
  refundNumber: string;
  amount: number | string;
  reason: string;
  status: string;
  orderId: string;
  order?: { orderNumber: string } | null;
  user?: { name: string; email: string } | null;
  createdAt: string;
  adminNote?: string | null;
  paymentReference?: string | null;
}

const STATUSES = ['REQUESTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'PROCESSING', 'COMPLETED'];

function RefundsContent() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const params = useSearchParams();
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState(params.get('status') ?? '');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [drafts, setDrafts] = useState<Record<string, { status: string; note: string; ref: string }>>({});

  const load = useCallback(async () => {
    const sp = new URLSearchParams({ limit: '50' });
    if (filter) sp.set('status', filter);
    try {
      const { data } = await apiWithMeta<Refund[]>(`/api/admin/refunds?${sp.toString()}`);
      setRefunds(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load refunds');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void load();
  }, [load]);

  async function update(r: Refund) {
    const d = drafts[r.id] ?? { status: r.status, note: '', ref: '' };
    setError('');
    setSuccess('');
    try {
      await api(`/api/admin/refunds/${r.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: d.status, note: d.note || undefined, paymentReference: d.ref || undefined }),
      });
      setSuccess(`Refund ${r.refundNumber} updated to ${titleCaseStatus(d.status)} (simulated workflow).`);
      void load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update refund');
    }
  }

  return (
    <div>
      <PageHeader title="Refund management" subtitle="Review simulated refund requests. Approving/completing never moves real money." />
      <div className="mb-4 max-w-xs">
        <Label htmlFor="rf-filter">Filter by status</Label>
        <Select id="rf-filter" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{titleCaseStatus(s)}</option>)}
        </Select>
      </div>
      {error ? <div className="mb-4"><ErrorBanner message={error} /></div> : null}
      {success ? <div className="mb-4"><SuccessBanner message={success} /></div> : null}
      {!isAdmin ? <p className="mb-4 rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-800">Support agents can view refunds. Only admins can change their status.</p> : null}

      {loading ? (
        <Spinner label="Loading refunds…" />
      ) : refunds.length === 0 ? (
        <p className="rounded-lg border border-dashed border-gray-300 bg-white px-4 py-10 text-center text-sm text-gray-500">No refund requests match this filter.</p>
      ) : (
        <ul className="space-y-3">
          {refunds.map((r) => {
            const d = drafts[r.id] ?? { status: r.status, note: '', ref: '' };
            const terminal = r.status === 'COMPLETED' || r.status === 'REJECTED';
            return (
              <li key={r.id} className="rounded-lg border border-gray-200 bg-white p-4 shadow-card">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-ink">
                    {r.refundNumber} · {formatCurrency(r.amount)}{' '}
                    <Badge tone={statusTone(r.status)}>{titleCaseStatus(r.status)}</Badge>
                  </p>
                  <span className="text-xs text-gray-400">{formatDate(r.createdAt)}</span>
                </div>
                <p className="mt-1 text-sm text-gray-600">
                  {r.user ? `${r.user.name} (${r.user.email})` : 'Customer'}
                  {r.order ? <> · Order <Link href={`/admin/orders/${r.orderId}`} className="font-medium text-brand-700 hover:underline">{r.order.orderNumber}</Link></> : null}
                </p>
                <p className="mt-1 text-sm text-gray-600">Reason: {r.reason}</p>
                {r.paymentReference ? <p className="text-xs text-gray-400">Payment reference: {r.paymentReference}</p> : null}
                {r.adminNote ? <p className="text-xs text-gray-400">Admin note: {r.adminNote}</p> : null}

                {isAdmin && !terminal ? (
                  <div className="mt-3 grid gap-2 border-t border-gray-100 pt-3 sm:grid-cols-[180px_1fr_200px_auto]">
                    <Select aria-label="Refund status" value={d.status} onChange={(e) => setDrafts((prev) => ({ ...prev, [r.id]: { ...d, status: e.target.value } }))}>
                      {STATUSES.map((s) => <option key={s} value={s}>{titleCaseStatus(s)}</option>)}
                    </Select>
                    <Input aria-label="Admin note" placeholder="Internal note to customer…" value={d.note} onChange={(e) => setDrafts((prev) => ({ ...prev, [r.id]: { ...d, note: e.target.value } }))} />
                    <Input aria-label="Payment reference" placeholder="Mock payment reference" value={d.ref} onChange={(e) => setDrafts((prev) => ({ ...prev, [r.id]: { ...d, ref: e.target.value } }))} />
                    <Button onClick={() => void update(r)}>Update</Button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function AdminRefundsPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <RefundsContent />
    </Suspense>
  );
}
