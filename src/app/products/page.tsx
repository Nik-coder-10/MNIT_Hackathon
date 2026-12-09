'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { api, apiWithMeta, classifyLoadError, type LoadFailure } from '@/lib/api-client';
import type { ProductLike } from '@/lib/format';
import { PageShell } from '@/components/layout';
import { ProductCard } from '@/components/product-card';
import { Button, EmptyState, Input, Label, PageHeader, Select, Spinner } from '@/components/ui';

interface Category { id: string; name: string; slug: string }

function ProductsContent() {
  const params = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<ProductLike[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [failure, setFailure] = useState<LoadFailure | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  const [search, setSearch] = useState(params.get('search') ?? '');
  const [category, setCategory] = useState(params.get('category') ?? '');
  const [brand, setBrand] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState('');
  const [sort, setSort] = useState('createdAt');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    api<Category[]>('/api/categories').then(setCategories).catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    setSearch(params.get('search') ?? '');
    setCategory(params.get('category') ?? '');
  }, [params]);

  const query = useMemo(() => {
    const sp = new URLSearchParams({ page: String(page), limit: '12', sort, order });
    if (search.trim()) sp.set('search', search.trim());
    if (category) sp.set('category', category);
    if (brand.trim()) sp.set('brand', brand.trim());
    if (minPrice) sp.set('minPrice', minPrice);
    if (maxPrice) sp.set('maxPrice', maxPrice);
    if (minRating) sp.set('rating', minRating);
    return sp.toString();
  }, [page, search, category, brand, minPrice, maxPrice, minRating, sort, order]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiWithMeta<ProductLike[]>(`/api/products?${query}`)
      .then(({ data, meta }) => {
        if (cancelled) return;
        setFailure(null);
        setProducts(data);
        setTotal(meta?.total ?? data.length);
        setTotalPages(meta?.totalPages ?? 1);
      })
      .catch((error) => {
        // Distinct from "no matches": the catalogue could not be loaded at all.
        if (!cancelled) setFailure(classifyLoadError(error));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query, retryKey]);

  function resetPage(fn: () => void) {
    return () => {
      setPage(1);
      fn();
    };
  }

  const brands = useMemo(() => Array.from(new Set(products.map((p) => p.brand))).sort(), [products]);

  return (
    <PageShell>
      <PageHeader title="Shop products" subtitle={`${total} product${total === 1 ? '' : 's'} found`} />
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="h-fit rounded-lg border border-gray-200 bg-white p-4 shadow-card lg:sticky lg:top-32">
          <div className="space-y-4">
            <div>
              <Label htmlFor="filter-search">Search</Label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
                <Input id="filter-search" className="pl-8" placeholder="Product or brand…" value={search} onChange={(e) => resetPage(() => setSearch(e.target.value))()} />
              </div>
            </div>
            <div>
              <Label htmlFor="filter-category">Category</Label>
              <Select id="filter-category" value={category} onChange={(e) => resetPage(() => setCategory(e.target.value))()}>
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>{c.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="filter-brand">Brand (in results)</Label>
              <Select id="filter-brand" value={brand} onChange={(e) => resetPage(() => setBrand(e.target.value))()}>
                <option value="">All brands</option>
                {brands.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="filter-min">Min ₹</Label>
                <Input id="filter-min" type="number" min="0" placeholder="0" value={minPrice} onChange={(e) => resetPage(() => setMinPrice(e.target.value))()} />
              </div>
              <div>
                <Label htmlFor="filter-max">Max ₹</Label>
                <Input id="filter-max" type="number" min="0" placeholder="99999" value={maxPrice} onChange={(e) => resetPage(() => setMaxPrice(e.target.value))()} />
              </div>
            </div>
            <div>
              <Label htmlFor="filter-rating">Minimum rating</Label>
              <Select id="filter-rating" value={minRating} onChange={(e) => resetPage(() => setMinRating(e.target.value))()}>
                <option value="">Any rating</option>
                <option value="4.5">4.5 &amp; above</option>
                <option value="4">4.0 &amp; above</option>
                <option value="3">3.0 &amp; above</option>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="filter-sort">Sort by</Label>
                <Select id="filter-sort" value={sort} onChange={(e) => { setPage(1); setSort(e.target.value); }}>
                  <option value="createdAt">Newest</option>
                  <option value="price">Price</option>
                  <option value="rating">Rating</option>
                  <option value="name">Name</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="filter-order">Order</Label>
                <Select id="filter-order" value={order} onChange={(e) => { setPage(1); setOrder(e.target.value as 'asc' | 'desc'); }}>
                  <option value="desc">High → Low</option>
                  <option value="asc">Low → High</option>
                </Select>
              </div>
            </div>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                setPage(1); setSearch(''); setCategory(''); setBrand(''); setMinPrice(''); setMaxPrice(''); setMinRating(''); setSort('createdAt'); setOrder('desc');
              }}
            >
              Clear filters
            </Button>
          </div>
        </aside>

        <section>
          {loading ? (
            <Spinner label="Loading products…" />
          ) : failure ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-800" role="alert">
              <p className="font-semibold">
                {failure.kind === 'network'
                  ? 'Could not reach the Shopverse server.'
                  : `Products could not be loaded (server error${failure.kind === 'api' ? `, HTTP ${failure.status}` : ''}).`}
              </p>
              <p className="mt-1">
                {failure.kind === 'network'
                  ? 'The product catalogue request never reached the server. Check the application server and your connection, then retry.'
                  : 'The catalogue request was answered with an error, usually a server-side database problem. This is not a filter mismatch — retry once the server is healthy.'}
              </p>
              <Button variant="outline" className="mt-3 bg-white" onClick={() => setRetryKey((k) => k + 1)}>Retry</Button>
            </div>
          ) : products.length === 0 ? (
            <EmptyState title="No products match your filters" body="Try a different search term, category or price range." />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
              {totalPages > 1 ? (
                <div className="mt-6 flex items-center justify-center gap-3">
                  <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Previous</Button>
                  <span className="text-sm text-gray-600">Page {page} of {totalPages}</span>
                  <Button variant="outline" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Next</Button>
                </div>
              ) : null}
            </>
          )}
        </section>
      </div>
    </PageShell>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <ProductsContent />
    </Suspense>
  );
}
