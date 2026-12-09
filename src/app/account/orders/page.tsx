'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { apiWithMeta } from '@/lib/api-client';
import { formatCurrency, formatDate, titleCaseStatus } from '@/lib/format';
import { AccountNav, PageShell } from '@/components/layout';
import { Badge, Button, EmptyState, PageHeader, Select, Spinner, statusTone } from '@/components/ui';

export interface OrderSummary {
  id: string;
  orderNumber: string;
  status: string;
  total: number | string;
  subtotal: number | string;
  deliveryFee: number | string;
  discount: number | string;
  paymentMethod: string;
  createdAt: string;
  items: { id: string; name: string; quantity: number; lineTotal: number | string; imageUrl: string }[];
}

const STATUSES = ['', 'PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'RETURN_REQUESTED', 'RETURNED', 'REFUND_INITIATED', 'REFUNDED', 'FAILED'];

function OrdersContent() {
  const params = useSearchParams();
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [status, setStatus] = useState(params.get('status') ?? '');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sp = new URLSearchParams({ page: String(page), limit: '10' });
    if (status) sp.set('status', status);
    apiWithMeta<OrderSummary[]>(`/api/orders?${sp.toString()}`)
      .then(({ data, meta }) => {
        setOrders(data);
        setTotalPages(meta?.totalPages ?? 1);
      })
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, [page, status]);

  return (
    <PageShell>
      <PageHeader title="My Orders" subtitle="Track, cancel or request a refund for your orders." />
      <AccountNav />
      <div className="mt-6">
        <div className="mb-4 max-w-xs">
          <label htmlFor="order-status" className="mb-1 block text-sm font-medium">Filter by status</label>
          <Select id="order-status" value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s ? titleCaseStatus(s) : 'All statuses'}</option>
            ))}
          </Select>
        </div>

        {loading ? (
          <Spinner label="Loading orders…" />
        ) : orders.length === 0 ? (
          <EmptyState title="No orders yet" body="When you place an order it will appear here with live tracking." action={<Link href="/products" className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">Start shopping</Link>} />
        ) : (
          <>
            <ul className="space-y-3">
              {orders.map((o) => (
                <li key={o.id} className="rounded-lg border border-gray-200 bg-white p-4 shadow-card">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <Link href={`/account/orders/${o.id}`} className="font-semibold text-brand-700 hover:underline">{o.orderNumber}</Link>
                      <p className="text-xs text-gray-500">Placed on {formatDate(o.createdAt)} · {o.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Mock online payment'}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge tone={statusTone(o.status)}>{titleCaseStatus(o.status)}</Badge>
                      <span className="font-bold">{formatCurrency(o.total)}</span>
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-gray-600">
                    {o.items.map((i) => `${i.name} × ${i.quantity}`).join(' · ')}
                  </p>
                  <Link href={`/account/orders/${o.id}`} className="mt-2 inline-block text-sm font-medium text-brand-700 hover:underline">View &amp; track order →</Link>
                </li>
              ))}
            </ul>
            {totalPages > 1 ? (
              <div className="mt-5 flex items-center justify-center gap-3">
                <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Previous</Button>
                <span className="text-sm text-gray-600">Page {page} of {totalPages}</span>
                <Button variant="outline" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Next</Button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </PageShell>
  );
}

export default function OrdersPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <OrdersContent />
    </Suspense>
  );
}
