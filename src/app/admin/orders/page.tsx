'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { apiWithMeta } from '@/lib/api-client';
import { formatCurrency, formatDate, titleCaseStatus } from '@/lib/format';
import { Badge, Button, Input, Label, PageHeader, Select, Spinner, statusTone } from '@/components/ui';
import type { OrderSummary } from '@/app/account/orders/page';

interface AdminOrder extends OrderSummary {
  user?: { id: string; name: string; email: string };
}

const STATUSES = ['', 'PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'RETURN_REQUESTED', 'RETURNED', 'REFUND_INITIATED', 'REFUNDED', 'FAILED'];

function AdminOrdersContent() {
  const params = useSearchParams();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(params.get('status') ?? '');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const sp = new URLSearchParams({ page: String(page), limit: '15' });
    if (status) sp.set('status', status);
    if (search.trim()) sp.set('search', search.trim());
    apiWithMeta<AdminOrder[]>(`/api/admin/orders?${sp.toString()}`)
      .then(({ data, meta }) => {
        setOrders(data);
        setTotalPages(meta?.totalPages ?? 1);
      })
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, [page, status, search]);

  return (
    <div>
      <PageHeader title="Orders" subtitle="Search, filter and open any order to update its status or add internal notes." />
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <div><Label htmlFor="ao-search">Search</Label><Input id="ao-search" value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} placeholder="Order number, customer name or email…" /></div>
        <div>
          <Label htmlFor="ao-status">Status</Label>
          <Select id="ao-status" value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
            {STATUSES.map((s) => <option key={s} value={s}>{s ? titleCaseStatus(s) : 'All statuses'}</option>)}
          </Select>
        </div>
      </div>

      {loading ? (
        <Spinner label="Loading orders…" />
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-card">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-gray-100 bg-gray-50 text-xs uppercase text-gray-500">
                <tr><th className="px-4 py-2.5">Order</th><th className="px-4 py-2.5">Customer</th><th className="px-4 py-2.5">Items</th><th className="px-4 py-2.5">Total</th><th className="px-4 py-2.5">Status</th><th className="px-4 py-2.5">Placed</th></tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-b border-gray-50 last:border-0">
                    <td className="px-4 py-2.5"><Link href={`/admin/orders/${o.id}`} className="font-medium text-brand-700 hover:underline">{o.orderNumber}</Link></td>
                    <td className="px-4 py-2.5">{o.user ? <>{o.user.name}<span className="block text-xs text-gray-400">{o.user.email}</span></> : '—'}</td>
                    <td className="px-4 py-2.5 text-gray-600">{o.items.map((i) => `${i.name} × ${i.quantity}`).join(', ')}</td>
                    <td className="px-4 py-2.5 font-medium">{formatCurrency(o.total)}</td>
                    <td className="px-4 py-2.5"><Badge tone={statusTone(o.status)}>{titleCaseStatus(o.status)}</Badge></td>
                    <td className="px-4 py-2.5 text-gray-500">{formatDate(o.createdAt)}</td>
                  </tr>
                ))}
                {orders.length === 0 ? <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-500">No orders match.</td></tr> : null}
              </tbody>
            </table>
          </div>
          {totalPages > 1 ? (
            <div className="mt-4 flex items-center justify-center gap-3">
              <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Previous</Button>
              <span className="text-sm text-gray-600">Page {page} of {totalPages}</span>
              <Button variant="outline" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Next</Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <AdminOrdersContent />
    </Suspense>
  );
}
