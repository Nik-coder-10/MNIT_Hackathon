'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api-client';
import { formatCurrency, formatDate, titleCaseStatus } from '@/lib/format';
import { ProductImg } from '@/components/product-card';
import { Badge, Button, Card, ErrorBanner, Label, PageHeader, Select, Spinner, SuccessBanner, Textarea, statusTone } from '@/components/ui';
import { useAuth } from '@/components/providers';

interface AdminOrderDetail {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  subtotal: number | string;
  discount: number | string;
  deliveryFee: number | string;
  total: number | string;
  shippingAddress: Record<string, string>;
  createdAt: string;
  user?: { id: string; name: string; email: string; phone?: string | null };
  items: { id: string; name: string; sku: string; imageUrl: string; quantity: number; lineTotal: number | string; unitPrice: number | string; discountedPrice: number | string | null }[];
  payment?: { status: string; method: string; transactionRef?: string | null; isMock: boolean } | null;
  shipments: { carrier: string; trackingNumber?: string | null; status: string; estimatedDelivery?: string | null; isSimulated: boolean }[];
  statusHistory: { id: string; fromStatus?: string | null; toStatus: string; note?: string | null; createdAt: string }[];
  notes: { id: string; body: string; createdAt: string; author: { name: string } }[];
}

const ALL_STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'RETURN_REQUESTED', 'RETURNED', 'REFUND_INITIATED', 'REFUNDED', 'FAILED'];

export default function AdminOrderDetailPage() {
  const params = useParams();
  const orderId = String(params.id ?? '');
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const [order, setOrder] = useState<AdminOrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setOrder(await api<AdminOrderDetail>(`/api/admin/orders/${orderId}`));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load order');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function updateStatus(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await api(`/api/admin/orders/${orderId}/status`, { method: 'PATCH', body: JSON.stringify({ status: newStatus, note: statusNote || undefined }) });
      setSuccess(`Status updated to ${titleCaseStatus(newStatus)}. The customer was notified.`);
      setStatusNote('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update status');
    } finally {
      setBusy(false);
    }
  }

  async function addNote(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api(`/api/admin/orders/${orderId}/notes`, { method: 'POST', body: JSON.stringify({ body: noteBody }) });
      setNoteBody('');
      setSuccess('Internal note added (visible to staff only).');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add note');
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <Spinner label="Loading order…" />;
  if (!order) return <ErrorBanner message={error || 'Order not found.'} />;

  const addr = order.shippingAddress;

  return (
    <div>
      <PageHeader title={order.orderNumber} subtitle={`Placed ${formatDate(order.createdAt)}`} />
      <Link href="/admin/orders" className="text-sm font-medium text-brand-700 hover:underline">← Back to orders</Link>
      <div className="mt-4 space-y-6">
        {error ? <ErrorBanner message={error} /> : null}
        {success ? <SuccessBanner message={success} /> : null}

        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <Card className="p-5">
              <h2 className="font-semibold text-ink">Items &amp; totals</h2>
              <ul className="mt-3 divide-y divide-gray-100">
                {order.items.map((i) => (
                  <li key={i.id} className="flex items-center gap-3 py-2.5 text-sm">
                    <ProductImg src={i.imageUrl} alt="" seedKey={i.sku} className="h-12 w-14 rounded object-cover" />
                    <span className="flex-1">{i.name} <span className="text-gray-400">× {i.quantity}</span></span>
                    <span className="font-medium">{formatCurrency(i.lineTotal)}</span>
                  </li>
                ))}
              </ul>
              <dl className="mt-3 space-y-1 border-t border-gray-100 pt-3 text-sm">
                <div className="flex justify-between"><dt className="text-gray-500">Subtotal</dt><dd>{formatCurrency(order.subtotal)}</dd></div>
                <div className="flex justify-between text-green-700"><dt>Discount</dt><dd>− {formatCurrency(order.discount)}</dd></div>
                <div className="flex justify-between"><dt className="text-gray-500">Delivery</dt><dd>{formatCurrency(order.deliveryFee)}</dd></div>
                <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{formatCurrency(order.total)}</dd></div>
                <div className="flex justify-between pt-1"><dt className="text-gray-500">Payment</dt><dd>{order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Mock online (simulated)'} · {order.payment ? titleCaseStatus(order.payment.status) : '—'}</dd></div>
              </dl>
            </Card>

            <Card className="p-5">
              <h2 className="font-semibold text-ink">Status history</h2>
              <ol className="mt-3 space-y-2 text-sm">
                {order.statusHistory.map((h) => (
                  <li key={h.id} className="flex flex-wrap items-center gap-2">
                    <Badge tone={statusTone(h.toStatus)}>{titleCaseStatus(h.toStatus)}</Badge>
                    <span className="text-gray-500">{formatDate(h.createdAt)}</span>
                    {h.note ? <span className="text-gray-600">{h.note}</span> : null}
                  </li>
                ))}
              </ol>
            </Card>

            <Card className="p-5">
              <h2 className="font-semibold text-ink">Internal notes <span className="text-xs font-normal text-gray-400">(staff only — never shown to customers)</span></h2>
              <ul className="mt-3 space-y-2">
                {order.notes.map((n) => (
                  <li key={n.id} className="rounded-md bg-amber-50 p-3 text-sm">
                    <p>{n.body}</p>
                    <p className="mt-1 text-xs text-gray-500">{n.author.name} · {formatDate(n.createdAt)}</p>
                  </li>
                ))}
                {order.notes.length === 0 ? <li className="text-sm text-gray-500">No internal notes yet.</li> : null}
              </ul>
              <form onSubmit={addNote} className="mt-3 space-y-2">
                <div><Label htmlFor="note-body">Add internal note</Label><Textarea id="note-body" rows={2} required value={noteBody} onChange={(e) => setNoteBody(e.target.value)} placeholder="e.g. Customer called — address confirmed." /></div>
                <Button type="submit" variant="dark" disabled={busy}>Add note</Button>
              </form>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="p-5 text-sm">
              <h2 className="font-semibold text-ink">Customer</h2>
              <p className="mt-2">{order.user?.name ?? '—'}<br /><span className="text-gray-500">{order.user?.email}</span></p>
              <h3 className="mt-4 font-semibold text-ink">Ship to</h3>
              <p className="mt-1 text-gray-600">{addr.fullName}<br />{addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}<br />{addr.city}, {addr.state} — {addr.postalCode}<br />{addr.country} · {addr.phone}</p>
              {order.shipments[0] ? (
                <>
                  <h3 className="mt-4 font-semibold text-ink">Shipment (simulated)</h3>
                  <p className="mt-1 text-gray-600">{order.shipments[0].carrier} · {order.shipments[0].trackingNumber ?? '—'} · {order.shipments[0].status}</p>
                </>
              ) : null}
            </Card>

            <Card className="p-5">
              <h2 className="font-semibold text-ink">Update status</h2>
              <Badge tone={statusTone(order.status)}>Current: {titleCaseStatus(order.status)}</Badge>
              {isAdmin ? (
                <form onSubmit={updateStatus} className="mt-3 space-y-3">
                  <div>
                    <Label htmlFor="ord-status">New status</Label>
                    <Select id="ord-status" required value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
                      <option value="">Select status…</option>
                      {ALL_STATUSES.filter((s) => s !== order.status).map((s) => <option key={s} value={s}>{titleCaseStatus(s)}</option>)}
                    </Select>
                  </div>
                  <div><Label htmlFor="ord-note">Note (optional)</Label><Textarea id="ord-note" rows={2} value={statusNote} onChange={(e) => setStatusNote(e.target.value)} placeholder="Visible in the customer's history" /></div>
                  <Button type="submit" className="w-full" disabled={busy || !newStatus}>Update status</Button>
                  <p className="text-xs text-gray-400">Only valid transitions are accepted; invalid ones return an error.</p>
                </form>
              ) : (
                <p className="mt-2 text-sm text-gray-500">Only admins can change order status. You can still add internal notes.</p>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
