'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api-client';
import { formatCurrency, formatDate, formatDateOnly, titleCaseStatus } from '@/lib/format';
import { AccountNav, PageShell } from '@/components/layout';
import { ProductImg } from '@/components/product-card';
import { Badge, Button, Card, ErrorBanner, Input, Label, PageHeader, Select, Spinner, SuccessBanner, Textarea, statusTone } from '@/components/ui';
import type { OrderSummary } from '../page';

interface OrderDetail extends Omit<OrderSummary, 'items'> {
  shippingAddress: Record<string, string>;
  items: {
    id: string; name: string; sku: string; imageUrl: string;
    unitPrice: number | string; discountedPrice: number | string | null;
    quantity: number; lineTotal: number | string;
  }[];
  payment?: { id: string; method: string; status: string; amount: number | string; transactionRef?: string | null; isMock: boolean } | null;
  shipments: { id: string; carrier: string; trackingNumber?: string | null; status: string; estimatedDelivery?: string | null; isSimulated: boolean }[];
  statusHistory: { id: string; fromStatus?: string | null; toStatus: string; note?: string | null; createdAt: string }[];
  refunds: { id: string; refundNumber: string; status: string; amount: number | string }[];
  complaints: { id: string; complaintNumber: string; category: string; status: string }[];
}

const FLOW = ['PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'];
const COMPLAINT_CATEGORIES = ['DAMAGED_PRODUCT', 'WRONG_PRODUCT_DELIVERED', 'MISSING_ITEM', 'LATE_DELIVERY', 'QUALITY_ISSUE', 'PAYMENT_ISSUE', 'OTHER'];

export default function OrderDetailPage() {
  const params = useParams();
  const orderId = String(params.id ?? '');
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [cancelReason, setCancelReason] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [complaintCategory, setComplaintCategory] = useState('DAMAGED_PRODUCT');
  const [complaintDesc, setComplaintDesc] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api<OrderDetail>(`/api/orders/${orderId}`);
      setOrder(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load order');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function act(fn: () => Promise<unknown>, okMsg: string) {
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await fn();
      setSuccess(okMsg);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  function cancelOrder(e: FormEvent) {
    e.preventDefault();
    void act(
      () => api(`/api/orders/${orderId}/cancel`, { method: 'POST', body: JSON.stringify({ reason: cancelReason }) }),
      'Order cancelled. Any reserved stock has been restored, and mock payments were marked for refund.',
    );
  }

  function requestRefund(e: FormEvent) {
    e.preventDefault();
    void act(
      () => api('/api/refunds', { method: 'POST', body: JSON.stringify({ orderId, reason: refundReason }) }),
      'Refund request submitted. Our team will review it under Refunds.',
    );
  }

  function submitComplaint(e: FormEvent) {
    e.preventDefault();
    void act(
      () => api('/api/complaints', { method: 'POST', body: JSON.stringify({ orderId, category: complaintCategory, description: complaintDesc }) }),
      'Complaint registered. Track it under Complaints.',
    );
  }

  if (loading) return <PageShell><Spinner label="Loading order…" /></PageShell>;
  if (!order) {
    return (
      <PageShell>
        <PageHeader title="Order not found" />
        <ErrorBanner message={error || 'This order could not be found.'} />
      </PageShell>
    );
  }

  const cancellable = ['PENDING', 'CONFIRMED', 'PROCESSING'].includes(order.status);
  const hasRefund = order.refunds.length > 0;
  const currentIdx = FLOW.indexOf(order.status);
  const shipment = order.shipments[0];
  const addr = order.shippingAddress;

  return (
    <PageShell>
      <PageHeader title={order.orderNumber} subtitle={`Placed on ${formatDate(order.createdAt)}`} />
      <AccountNav />
      <div className="mt-6 space-y-6">
        {error ? <ErrorBanner message={error} /> : null}
        {success ? <SuccessBanner message={success} /> : null}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white p-4 shadow-card">
          <Badge tone={statusTone(order.status)}>{titleCaseStatus(order.status)}</Badge>
          <span className="text-sm text-gray-600">
            Payment: {order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Mock online payment'}
            {order.payment ? ` · ${titleCaseStatus(order.payment.status)}${order.payment.isMock ? ' (simulated)' : ''}` : ''}
          </span>
        </div>

        {/* Visual tracking */}
        <Card className="p-5">
          <h2 className="font-semibold text-ink">Tracking progress</h2>
          <p className="mt-1 text-xs text-amber-700">Tracking shown here is simulated — no courier API is integrated.</p>
          {currentIdx >= 0 ? (
            <ol className="mt-4 flex flex-wrap gap-1" aria-label="Order progress">
              {FLOW.map((s, i) => (
                <li key={s} className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${i <= currentIdx ? 'bg-brand-600 text-white' : 'bg-gray-100 text-gray-500'}`}>
                  {titleCaseStatus(s)}
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-3 text-sm text-gray-600">This order is {titleCaseStatus(order.status).toLowerCase()} and is no longer in the delivery flow.</p>
          )}
          {shipment ? (
            <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
              <div><dt className="text-gray-500">Carrier</dt><dd>{shipment.carrier}{shipment.isSimulated ? ' (simulated)' : ''}</dd></div>
              <div><dt className="text-gray-500">Tracking number</dt><dd>{shipment.trackingNumber ?? '—'}</dd></div>
              <div><dt className="text-gray-500">Estimated delivery</dt><dd>{formatDateOnly(shipment.estimatedDelivery)}</dd></div>
            </dl>
          ) : null}
        </Card>

        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <Card className="p-5">
              <h2 className="font-semibold text-ink">Items</h2>
              <ul className="mt-3 divide-y divide-gray-100">
                {order.items.map((i) => (
                  <li key={i.id} className="flex items-center gap-3 py-3 text-sm">
                    <ProductImg src={i.imageUrl} alt="" seedKey={i.sku} className="h-14 w-16 rounded object-cover" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{i.name}</span>
                      <span className="text-gray-500">{formatCurrency(i.discountedPrice ?? i.unitPrice)} × {i.quantity}</span>
                    </span>
                    <span className="font-semibold">{formatCurrency(i.lineTotal)}</span>
                  </li>
                ))}
              </ul>
              <dl className="mt-3 space-y-1 border-t border-gray-100 pt-3 text-sm">
                <div className="flex justify-between"><dt className="text-gray-500">Subtotal</dt><dd>{formatCurrency(order.subtotal)}</dd></div>
                <div className="flex justify-between text-green-700"><dt>Discount</dt><dd>− {formatCurrency(order.discount)}</dd></div>
                <div className="flex justify-between"><dt className="text-gray-500">Delivery</dt><dd>{formatCurrency(order.deliveryFee)}</dd></div>
                <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{formatCurrency(order.total)}</dd></div>
              </dl>
            </Card>

            <Card className="p-5">
              <h2 className="font-semibold text-ink">Status history</h2>
              <ol className="mt-3 space-y-3 border-l-2 border-gray-200 pl-4">
                {order.statusHistory.map((h) => (
                  <li key={h.id} className="relative text-sm">
                    <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-brand-600" aria-hidden />
                    <p className="font-medium">{h.fromStatus ? `${titleCaseStatus(h.fromStatus)} → ` : ''}{titleCaseStatus(h.toStatus)}</p>
                    {h.note ? <p className="text-gray-600">{h.note}</p> : null}
                    <p className="text-xs text-gray-400">{formatDate(h.createdAt)}</p>
                  </li>
                ))}
              </ol>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="p-5 text-sm">
              <h2 className="font-semibold text-ink">Delivery address</h2>
              <p className="mt-2 text-gray-600">
                {addr.fullName}<br />{addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}<br />{addr.city}, {addr.state} — {addr.postalCode}<br />{addr.country} · {addr.phone}
              </p>
            </Card>

            {cancellable ? (
              <Card className="p-5">
                <h2 className="font-semibold text-ink">Cancel this order</h2>
                <form onSubmit={cancelOrder} className="mt-3 space-y-3">
                  <div><Label htmlFor="cancel-reason">Cancellation reason *</Label><Textarea id="cancel-reason" rows={3} required value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Why are you cancelling?" /></div>
                  <Button type="submit" variant="danger" className="w-full" disabled={busy}>Cancel order</Button>
                </form>
              </Card>
            ) : null}

            {!hasRefund && order.status !== 'CANCELLED' && order.status !== 'FAILED' ? (
              <Card className="p-5">
                <h2 className="font-semibold text-ink">Request a refund</h2>
                <form onSubmit={requestRefund} className="mt-3 space-y-3">
                  <div><Label htmlFor="refund-reason">Reason *</Label><Textarea id="refund-reason" rows={3} required value={refundReason} onChange={(e) => setRefundReason(e.target.value)} placeholder="Please describe why you need a refund (min. 10 characters)." /></div>
                  <Button type="submit" variant="outline" className="w-full" disabled={busy}>Submit refund request</Button>
                  <p className="text-xs text-gray-400">Refunds follow a simulated review workflow — no real money moves in this demo.</p>
                </form>
              </Card>
            ) : null}

            {hasRefund ? (
              <Card className="p-5 text-sm">
                <h2 className="font-semibold text-ink">Refund</h2>
                {order.refunds.map((r) => (
                  <p key={r.id} className="mt-2">{r.refundNumber} · {formatCurrency(r.amount)} · <Badge tone={statusTone(r.status)}>{titleCaseStatus(r.status)}</Badge></p>
                ))}
                <Link href="/account/refunds" className="mt-2 inline-block font-medium text-brand-700 hover:underline">View refund details →</Link>
              </Card>
            ) : null}

            <Card className="p-5">
              <h2 className="font-semibold text-ink">Report a problem</h2>
              <form onSubmit={submitComplaint} className="mt-3 space-y-3">
                <div>
                  <Label htmlFor="complaint-category">Issue type</Label>
                  <Select id="complaint-category" value={complaintCategory} onChange={(e) => setComplaintCategory(e.target.value)}>
                    {COMPLAINT_CATEGORIES.map((c) => <option key={c} value={c}>{titleCaseStatus(c)}</option>)}
                  </Select>
                </div>
                <div><Label htmlFor="complaint-desc">Describe the issue *</Label><Textarea id="complaint-desc" rows={3} required value={complaintDesc} onChange={(e) => setComplaintDesc(e.target.value)} placeholder="What went wrong with this order?" /></div>
                <Button type="submit" variant="outline" className="w-full" disabled={busy}>Register complaint</Button>
              </form>
              {order.complaints.length ? (
                <p className="mt-3 text-sm text-gray-600">
                  Related complaints: {order.complaints.map((c) => `${c.complaintNumber} (${titleCaseStatus(c.status)})`).join(', ')}{' '}
                  <Link href="/account/complaints" className="font-medium text-brand-700 hover:underline">View</Link>
                </p>
              ) : null}
            </Card>

            <Card className="p-5 text-sm">
              <h2 className="font-semibold text-ink">Need more help?</h2>
              <p className="mt-1 text-gray-600">Open a support ticket and chat with our team.</p>
              <Link href="/account/support" className="mt-2 inline-block rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">Create support ticket</Link>
              <div className="mt-3"><Input type="hidden" value={orderId} readOnly aria-hidden /></div>
            </Card>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
