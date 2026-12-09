'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api-client';
import { formatCurrency, formatDate, titleCaseStatus } from '@/lib/format';
import { AccountNav, PageShell } from '@/components/layout';
import { Badge, EmptyState, PageHeader, Spinner, statusTone } from '@/components/ui';

interface Refund {
  id: string;
  refundNumber: string;
  amount: number | string;
  reason: string;
  status: string;
  orderId: string;
  createdAt: string;
  order?: { orderNumber: string } | null;
}

export default function RefundsPage() {
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<Refund[]>('/api/refunds')
      .then(setRefunds)
      .catch(() => setRefunds([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageShell>
      <PageHeader title="My refunds" subtitle="Simulated refund workflow — no real money moves in this demo." />
      <AccountNav />
      <div className="mt-6">
        {loading ? (
          <Spinner label="Loading refunds…" />
        ) : refunds.length === 0 ? (
          <EmptyState title="No refund requests yet" body="You can request a refund from any eligible order under My Orders." action={<Link href="/account/orders" className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">Go to My Orders</Link>} />
        ) : (
          <ul className="space-y-3">
            {refunds.map((r) => (
              <li key={r.id} className="rounded-lg border border-gray-200 bg-white p-4 shadow-card">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-ink">{r.refundNumber}</p>
                  <Badge tone={statusTone(r.status)}>{titleCaseStatus(r.status)}</Badge>
                </div>
                <p className="mt-1 text-sm text-gray-600">
                  {r.order?.orderNumber ? <>Order <Link href={`/account/orders/${r.orderId}`} className="font-medium text-brand-700 hover:underline">{r.order.orderNumber}</Link> · </> : null}
                  {formatCurrency(r.amount)} · requested {formatDate(r.createdAt)}
                </p>
                <p className="mt-1 text-sm text-gray-600">Reason: {r.reason}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </PageShell>
  );
}
