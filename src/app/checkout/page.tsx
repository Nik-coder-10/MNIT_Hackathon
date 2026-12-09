'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api-client';
import { formatCurrency } from '@/lib/format';
import { PageShell } from '@/components/layout';
import { ProductImg } from '@/components/product-card';
import { Button, Card, ErrorBanner, Input, Label, PageHeader, Spinner } from '@/components/ui';
import { useAuth, useCart } from '@/components/providers';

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

const emptyAddress = { fullName: '', phone: '', line1: '', line2: '', city: '', state: '', postalCode: '', country: 'India', isDefault: true };

export default function CheckoutPage() {
  const { user } = useAuth();
  const { cart, refreshCart } = useCart();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressId, setAddressId] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState(emptyAddress);
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'MOCK_ONLINE'>('COD');
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [placed, setPlaced] = useState<{ id: string; orderNumber: string } | null>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        await refreshCart();
        const addrs = await api<Address[]>('/api/addresses');
        setAddresses(addrs);
        const def = addrs.find((a) => a.isDefault) ?? addrs[0];
        if (def) setAddressId(def.id);
        else setShowNew(true);
      } catch {
        setShowNew(true);
      } finally {
        setLoading(false);
      }
    })();
  }, [user, refreshCart]);

  async function createAddress(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const addr = await api<Address>('/api/addresses', {
        method: 'POST',
        body: JSON.stringify({ ...form, line2: form.line2 || undefined }),
      });
      setAddresses((prev) => [addr, ...prev.filter((a) => a.id !== addr.id)]);
      setAddressId(addr.id);
      setShowNew(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save address');
    }
  }

  async function placeOrder() {
    setError('');
    if (!addressId) {
      setError('Please select or add a delivery address.');
      setShowNew(true);
      return;
    }
    setPlacing(true);
    try {
      const order = await api<{ id: string; orderNumber: string }>('/api/checkout', {
        method: 'POST',
        body: JSON.stringify({ addressId, paymentMethod }),
      });
      setPlaced(order);
      await refreshCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not place order');
    } finally {
      setPlacing(false);
    }
  }

  if (!user) {
    return (
      <PageShell>
        <PageHeader title="Checkout" />
        <p className="text-sm text-gray-600">Please <Link href="/login?next=/checkout" className="font-medium text-brand-700 hover:underline">sign in</Link> to check out.</p>
      </PageShell>
    );
  }

  if (placed) {
    return (
      <PageShell>
        <div className="mx-auto max-w-lg text-center">
          <PageHeader title="Order placed successfully" />
          <Card className="p-8">
            <p className="text-4xl" aria-hidden>🎉</p>
            <p className="mt-3 text-sm text-gray-600">
              Thank you! Your order <span className="font-semibold text-ink">{placed.orderNumber}</span> has been saved.
              {paymentMethod === 'MOCK_ONLINE' ? ' This was a mock online payment — no real charge was made.' : ' Please keep payment ready for Cash on Delivery.'}
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Link href={`/account/orders/${placed.id}`} className="rounded-md bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">Track your order</Link>
              <Link href="/products" className="rounded-md border border-gray-300 px-5 py-2.5 text-sm font-medium hover:bg-gray-50">Continue shopping</Link>
            </div>
          </Card>
        </div>
      </PageShell>
    );
  }

  if (loading) return <PageShell><Spinner label="Preparing checkout…" /></PageShell>;

  if (!cart || cart.items.length === 0) {
    return (
      <PageShell>
        <PageHeader title="Checkout" />
        <p className="text-sm text-gray-600">Your cart is empty. <Link href="/products" className="font-medium text-brand-700 hover:underline">Browse products</Link> first.</p>
      </PageShell>
    );
  }

  const { totals } = cart;

  return (
    <PageShell>
      <PageHeader title="Checkout" subtitle="Review your cart, pick an address and payment method." />
      {error ? <div className="mb-4"><ErrorBanner message={error} /></div> : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-ink">1 · Delivery address</h2>
              <button className="text-sm font-medium text-brand-700 hover:underline" onClick={() => setShowNew((v) => !v)}>
                {showNew ? 'Hide form' : '+ Add new address'}
              </button>
            </div>

            {addresses.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {addresses.map((a) => (
                  <li key={a.id}>
                    <label className={`flex cursor-pointer gap-3 rounded-md border p-3 text-sm ${addressId === a.id ? 'border-brand-600 bg-brand-50' : 'border-gray-200 hover:border-gray-300'}`}>
                      <input type="radio" name="address" checked={addressId === a.id} onChange={() => setAddressId(a.id)} className="mt-0.5 accent-brand-600" />
                      <span>
                        <span className="font-semibold">{a.fullName}</span> <span className="text-gray-500">· {a.phone}</span>
                        <span className="block text-gray-600">{a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} — {a.postalCode}, {a.country}</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            ) : null}

            {showNew ? (
              <form onSubmit={createAddress} className="mt-4 grid gap-3 sm:grid-cols-2">
                <div><Label htmlFor="co-name">Full name *</Label><Input id="co-name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
                <div><Label htmlFor="co-phone">Phone *</Label><Input id="co-phone" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                <div className="sm:col-span-2"><Label htmlFor="co-line1">Address line 1 *</Label><Input id="co-line1" required value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} /></div>
                <div className="sm:col-span-2"><Label htmlFor="co-line2">Address line 2</Label><Input id="co-line2" value={form.line2} onChange={(e) => setForm({ ...form, line2: e.target.value })} /></div>
                <div><Label htmlFor="co-city">City *</Label><Input id="co-city" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
                <div><Label htmlFor="co-state">State *</Label><Input id="co-state" required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></div>
                <div><Label htmlFor="co-pin">PIN code *</Label><Input id="co-pin" required value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} /></div>
                <div><Label htmlFor="co-country">Country</Label><Input id="co-country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} /></div>
                <div className="sm:col-span-2"><Button type="submit" variant="dark">Save address</Button></div>
              </form>
            ) : null}
          </Card>

          <Card className="p-5">
            <h2 className="font-semibold text-ink">2 · Review cart</h2>
            <ul className="mt-3 divide-y divide-gray-100">
              {cart.items.map((item) => {
                const price = Number(item.product.price);
                const eff = item.product.discountedPrice == null ? price : Number(item.product.discountedPrice);
                return (
                  <li key={item.id} className="flex items-center gap-3 py-2.5 text-sm">
                    <ProductImg src={item.product.imageUrl} alt="" seedKey={item.product.slug} className="h-12 w-14 rounded object-cover" />
                    <span className="min-w-0 flex-1 truncate">{item.product.name} <span className="text-gray-400">× {item.quantity}</span></span>
                    <span className="font-medium">{formatCurrency(eff * item.quantity)}</span>
                  </li>
                );
              })}
            </ul>
            <Link href="/cart" className="text-sm font-medium text-brand-700 hover:underline">Edit cart</Link>
          </Card>

          <Card className="p-5">
            <h2 className="font-semibold text-ink">3 · Payment method</h2>
            <div className="mt-3 space-y-2">
              <label className={`flex cursor-pointer gap-3 rounded-md border p-3 text-sm ${paymentMethod === 'COD' ? 'border-brand-600 bg-brand-50' : 'border-gray-200'}`}>
                <input type="radio" name="pay" checked={paymentMethod === 'COD'} onChange={() => setPaymentMethod('COD')} className="mt-0.5 accent-brand-600" />
                <span><span className="font-semibold">Cash on Delivery</span><span className="block text-gray-500">Pay when your order arrives.</span></span>
              </label>
              <label className={`flex cursor-pointer gap-3 rounded-md border p-3 text-sm ${paymentMethod === 'MOCK_ONLINE' ? 'border-brand-600 bg-brand-50' : 'border-gray-200'}`}>
                <input type="radio" name="pay" checked={paymentMethod === 'MOCK_ONLINE'} onChange={() => setPaymentMethod('MOCK_ONLINE')} className="mt-0.5 accent-brand-600" />
                <span>
                  <span className="font-semibold">Mock online payment</span>
                  <span className="block text-gray-500">Simulated only — <strong>no real payment is processed</strong> and no card details are collected.</span>
                </span>
              </label>
            </div>
          </Card>
        </div>

        <Card className="h-fit p-5 lg:sticky lg:top-32">
          <h2 className="font-semibold text-ink">Order summary</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-gray-500">Subtotal</dt><dd>{formatCurrency(totals.subtotal)}</dd></div>
            <div className="flex justify-between text-green-700"><dt>Product discount</dt><dd>− {formatCurrency(totals.discount)}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Delivery</dt><dd>{totals.deliveryFee === 0 ? 'FREE' : formatCurrency(totals.deliveryFee)}</dd></div>
            <div className="flex justify-between border-t border-gray-200 pt-2 text-base font-bold"><dt>Total</dt><dd>{formatCurrency(totals.total)}</dd></div>
          </dl>
          <Button className="mt-4 w-full py-2.5" disabled={placing} onClick={() => void placeOrder()}>
            {placing ? 'Placing order…' : 'Place order'}
          </Button>
          <p className="mt-2 text-center text-xs text-gray-400">Stock is reserved and totals are recalculated securely on the server.</p>
        </Card>
      </div>
    </PageShell>
  );
}
