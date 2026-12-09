'use client';

import Link from 'next/link';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { api } from '@/lib/api-client';
import { formatCurrency } from '@/lib/format';
import { PageShell } from '@/components/layout';
import { ProductImg } from '@/components/product-card';
import { Button, Card, EmptyState, PageHeader, Spinner } from '@/components/ui';
import { useAuth, useCart } from '@/components/providers';
import { useEffect, useState } from 'react';

export default function CartPage() {
  const { user, loading: authLoading } = useAuth();
  const { cart, refreshCart } = useCart();
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading) {
      void refreshCart().finally(() => setLoading(false));
    }
  }, [authLoading, refreshCart]);

  async function updateQty(productId: string, quantity: number) {
    setBusyId(productId);
    setError('');
    try {
      await api(`/api/cart/items/${productId}`, { method: 'PATCH', body: JSON.stringify({ quantity }) });
      await refreshCart();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update quantity');
    } finally {
      setBusyId(null);
    }
  }

  async function remove(productId: string) {
    setBusyId(productId);
    try {
      await api(`/api/cart/items/${productId}`, { method: 'DELETE' });
      await refreshCart();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not remove item');
    } finally {
      setBusyId(null);
    }
  }

  async function clear() {
    try {
      await api('/api/cart', { method: 'DELETE' });
      await refreshCart();
    } catch {
      setError('Could not clear cart');
    }
  }

  if (authLoading || loading) return <PageShell><Spinner label="Loading your cart…" /></PageShell>;

  if (!user) {
    return (
      <PageShell>
        <PageHeader title="Your cart" />
        <EmptyState
          title="Sign in to view your cart"
          body="Your cart is saved to your account so it is still here after you sign out and back in."
          action={<Link href="/login?next=/cart" className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">Sign in</Link>}
        />
      </PageShell>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <PageShell>
        <PageHeader title="Your cart" subtitle="0 items" />
        <EmptyState title="Your cart is empty" body="Browse products and add something you like." action={<Link href="/products" className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">Continue shopping</Link>} />
      </PageShell>
    );
  }

  const { totals } = cart;

  return (
    <PageShell>
      <PageHeader title="Your cart" subtitle={`${cart.itemCount} item${cart.itemCount === 1 ? '' : 's'} · saved to your account`} />
      {error ? <p className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <ul className="space-y-3">
          {cart.items.map((item) => {
            const price = Number(item.product.price);
            const effective = item.product.discountedPrice == null ? price : Number(item.product.discountedPrice);
            return (
              <li key={item.id} className="flex gap-4 rounded-lg border border-gray-200 bg-white p-3 shadow-card">
                <Link href={`/products/${item.product.slug}`} className="shrink-0">
                  <ProductImg src={item.product.imageUrl} alt={item.product.name} seedKey={item.product.slug} className="h-24 w-28 rounded object-cover" />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/products/${item.product.slug}`} className="line-clamp-2 font-medium text-ink hover:text-brand-700">{item.product.name}</Link>
                  <p className="mt-0.5 text-xs text-gray-500">{item.product.brand} · {item.product.stockQuantity} in stock</p>
                  <div className="mt-2 flex items-center gap-3">
                    <span className="flex items-center rounded-md border border-gray-300">
                      <button className="px-2.5 py-1.5 hover:bg-gray-50" onClick={() => void updateQty(item.productId, Math.max(1, item.quantity - 1))} disabled={busyId === item.productId || item.quantity <= 1} aria-label="Decrease quantity">
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="min-w-8 text-center text-sm font-semibold">{item.quantity}</span>
                      <button className="px-2.5 py-1.5 hover:bg-gray-50" onClick={() => void updateQty(item.productId, item.quantity + 1)} disabled={busyId === item.productId} aria-label="Increase quantity">
                        <Plus className="h-4 w-4" />
                      </button>
                    </span>
                    <button className="inline-flex items-center gap-1 text-sm text-red-600 hover:underline" onClick={() => void remove(item.productId)} disabled={busyId === item.productId}>
                      <Trash2 className="h-4 w-4" /> Remove
                    </button>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-ink">{formatCurrency(effective * item.quantity)}</p>
                  {effective < price ? <p className="text-xs text-gray-400 line-through">{formatCurrency(price * item.quantity)}</p> : null}
                </div>
              </li>
            );
          })}
        </ul>

        <Card className="h-fit p-5 lg:sticky lg:top-32">
          <h2 className="font-semibold text-ink">Order summary</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-gray-500">Subtotal</dt><dd>{formatCurrency(totals.subtotal)}</dd></div>
            <div className="flex justify-between text-green-700"><dt>Product discount</dt><dd>− {formatCurrency(totals.discount)}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Delivery</dt><dd>{totals.deliveryFee === 0 ? 'FREE' : formatCurrency(totals.deliveryFee)}</dd></div>
            <div className="flex justify-between border-t border-gray-200 pt-2 text-base font-bold"><dt>Total</dt><dd>{formatCurrency(totals.total)}</dd></div>
          </dl>
          <p className="mt-2 text-xs text-gray-400">Totals are recalculated on the server at checkout — browser values are never trusted.</p>
          <Link href="/checkout" className="mt-4 block rounded-md bg-brand-600 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-brand-700">
            Proceed to checkout
          </Link>
          <Button variant="outline" className="mt-2 w-full" onClick={() => void clear()}>Clear cart</Button>
        </Card>
      </div>
    </PageShell>
  );
}
