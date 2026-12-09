'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BadgePercent, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import { api, classifyLoadError, type LoadFailure } from '@/lib/api-client';
import type { ProductLike } from '@/lib/format';
import { ProductCard, ProductImg } from '@/components/product-card';
import { PageShell } from '@/components/layout';
import { Button, Spinner } from '@/components/ui';

interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  _count?: { products: number };
}

function ProductRow({ title, products }: { title: string; products: ProductLike[] }) {
  if (!products.length) return null;
  return (
    <section className="mt-10">
      <div className="mb-4 flex items-end justify-between">
        <h2 className="text-xl font-bold text-ink">{title}</h2>
        <Link href="/products" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">
          See all <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}

function HomeContent() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [featured, setFeatured] = useState<ProductLike[]>([]);
  const [recent, setRecent] = useState<ProductLike[]>([]);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<LoadFailure | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setFailure(null);
      try {
        const [cats, feat, rec] = await Promise.all([
          api<Category[]>('/api/categories'),
          api<ProductLike[]>('/api/products?sort=rating&order=desc&limit=10'),
          api<ProductLike[]>('/api/products?sort=createdAt&order=desc&limit=10'),
        ]);
        if (cancelled) return;
        setCategories(cats);
        setFeatured(feat);
        setRecent(rec);
      } catch (error) {
        // Keep failure states distinct: network unreachable vs API/database
        // error vs a successful-but-empty catalogue are different problems.
        if (!cancelled) setFailure(classifyLoadError(error));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [retryKey]);

  return (
    <PageShell>
      {/* Hero / promo */}
      <section className="overflow-hidden rounded-xl bg-gray-900 text-white">
        <div className="grid items-center gap-6 px-6 py-10 md:grid-cols-2 md:px-10">
          <div>
            <p className="mb-2 inline-flex items-center gap-1 rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold">
              <BadgePercent className="h-3.5 w-3.5" /> FESTIVE SALE · UP TO 40% OFF
            </p>
            <h1 className="text-3xl font-bold leading-tight md:text-4xl">Everyday essentials, delivered with care.</h1>
            <p className="mt-3 max-w-md text-sm text-gray-300">
              Electronics, home, clothing, grocery and more — with real accounts, persistent cart, order tracking,
              refunds and human support. Payments here are mocked; no real charge is ever made.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/products" className="rounded-md bg-brand-600 px-5 py-2.5 text-sm font-semibold hover:bg-brand-700">Shop now</Link>
              <Link href="/account/support" className="rounded-md border border-gray-600 px-5 py-2.5 text-sm font-semibold hover:bg-gray-800">Get support</Link>
            </div>
          </div>
          <div className="hidden overflow-hidden rounded-lg md:block">
            <ProductImg src="https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1000&q=80" alt="Shopping at Shopverse" seedKey="hero-shopping" className="aspect-[4/3] w-full object-cover" />
          </div>
        </div>
        <div className="grid gap-3 border-t border-gray-800 px-6 py-4 text-xs text-gray-300 sm:grid-cols-3">
          <span className="flex items-center gap-2"><Truck className="h-4 w-4 text-brand-400" /> Free delivery on orders over ₹999</span>
          <span className="flex items-center gap-2"><RotateCcw className="h-4 w-4 text-brand-400" /> Easy refund &amp; return requests</span>
          <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-brand-400" /> Secure sign-in · your cart is saved</span>
        </div>
      </section>

      {loading ? (
        <Spinner label="Loading products from the store…" />
      ) : failure?.kind === 'network' ? (
        <div className="mt-8 rounded-lg border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-800" role="alert">
          <p className="font-semibold">Could not reach the Shopverse server.</p>
          <p className="mt-1">Your connection to the store failed before any product data was returned. Check that the application server is running and your network connection is up, then try again.</p>
          <Button variant="outline" className="mt-3 bg-white" onClick={() => setRetryKey((k) => k + 1)}>Retry</Button>
        </div>
      ) : failure?.kind === 'api' ? (
        <div className="mt-8 rounded-lg border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-800" role="alert">
          <p className="font-semibold">Products could not be loaded (server error).</p>
          <p className="mt-1">
            The store API responded with HTTP {failure.status}
            {failure.message ? `: ${failure.message}` : ''}. This usually means the server-side database is
            unreachable or misconfigured — refreshing alone will not fix it until the server is healthy.
          </p>
          <Button variant="outline" className="mt-3 bg-white" onClick={() => setRetryKey((k) => k + 1)}>Retry</Button>
        </div>
      ) : (
        <>
          {categories.length === 0 && featured.length === 0 ? (
            <div className="mt-8 rounded-lg border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-800" role="status">
              <p className="font-semibold">No products in the catalogue yet.</p>
              <p className="mt-1">
                The store responded successfully, but the catalogue is empty. If you administer this deployment,
                seed the database with <code className="font-mono">npm run db:seed</code> and refresh this page.
              </p>
              <Button variant="outline" className="mt-3 bg-white" onClick={() => setRetryKey((k) => k + 1)}>Retry</Button>
            </div>
          ) : null}

          {categories.length > 0 ? (
          <section className="mt-10">
            <h2 className="mb-4 text-xl font-bold text-ink">Shop by category</h2>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {categories.map((c) => (
                <Link key={c.id} href={`/products?category=${c.slug}`} className="group overflow-hidden rounded-lg border border-gray-200 bg-white shadow-card hover:shadow-card-hover">
                  <span className="block aspect-[16/9] overflow-hidden bg-gray-50">
                    <ProductImg src={c.imageUrl ?? ''} alt={c.name} seedKey={c.slug} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                  </span>
                  <span className="block px-3 py-2.5">
                    <span className="block text-sm font-semibold text-ink">{c.name}</span>
                    <span className="block text-xs text-gray-500">{c._count?.products ?? 0} products</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
          ) : null}

          <ProductRow title="Featured products" products={featured} />
          <ProductRow title="Recently added" products={recent} />
        </>
      )}
    </PageShell>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<Spinner />}>
      <HomeContent />
    </Suspense>
  );
}
