'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Check, Minus, Plus, RotateCcw, ShieldCheck, ShoppingCart, Truck } from 'lucide-react';
import { api } from '@/lib/api-client';
import { discountPercent, formatCurrency, type ProductLike } from '@/lib/format';
import { PageShell } from '@/components/layout';
import { ProductImg, RatingStars } from '@/components/product-card';
import { Button, Card, EmptyState, ErrorBanner, Input, Label, Select, Spinner, Textarea } from '@/components/ui';
import { useAuth, useCart } from '@/components/providers';

interface Review {
  id: string;
  rating: number;
  title?: string | null;
  body: string;
  createdAt: string;
  user: { name: string };
}

interface ProductDetail extends ProductLike {
  images: { url: string; alt?: string | null }[];
  reviews: Review[];
}

export default function ProductDetailPage() {
  const params = useParams();
  const slug = String(params.slug ?? '');
  const router = useRouter();
  const { user } = useAuth();
  const { addToCart, refreshCart } = useCart();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [qty, setQty] = useState(1);
  const [selectedImg, setSelectedImg] = useState(0);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewBody, setReviewBody] = useState('');
  const [reviewMsg, setReviewMsg] = useState('');

  useEffect(() => {
    if (!slug) return;
    api<ProductDetail>(`/api/products/${encodeURIComponent(slug)}`)
      .then(setProduct)
      .catch((e) => setError(e instanceof Error ? e.message : 'Product not found'))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <PageShell><Spinner label="Loading product…" /></PageShell>;
  if (error || !product) {
    return (
      <PageShell>
        <EmptyState title="Product not found" body={error || 'This product may have been removed.'} action={<Link href="/products" className="text-brand-700 underline">Back to products</Link>} />
      </PageShell>
    );
  }

  const price = Number(product.price);
  const discounted = product.discountedPrice == null ? null : Number(product.discountedPrice);
  const effective = discounted ?? price;
  const pct = discountPercent(price, discounted);
  const gallery = product.images?.length ? product.images.map((i) => i.url) : [product.imageUrl];
  const outOfStock = product.stockQuantity <= 0;
  const freeDelivery = effective * qty >= 999;

  async function handleAdd() {
    setAdding(true);
    setAdded(false);
    try {
      await addToCart(product!.id, qty);
      setAdded(true);
      void refreshCart();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add to cart');
    } finally {
      setAdding(false);
    }
  }

  async function submitReview(e: FormEvent) {
    e.preventDefault();
    setReviewMsg('');
    try {
      await api(`/api/products/${product!.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating: reviewRating, title: reviewTitle || undefined, body: reviewBody }),
      });
      setReviewMsg('Thanks! Your review was submitted and will appear after approval by our team.');
      setReviewBody('');
      setReviewTitle('');
    } catch (err) {
      setReviewMsg(err instanceof Error ? err.message : 'Could not submit review');
    }
  }

  return (
    <PageShell>
      <nav className="mb-4 text-sm text-gray-500" aria-label="Breadcrumb">
        <Link href="/products" className="hover:text-brand-700">Products</Link>
        {product.category ? (
          <> / <Link href={`/products?category=${product.category.slug}`} className="hover:text-brand-700">{product.category.name}</Link></>
        ) : null}
        <span aria-current="page" className="text-ink"> / {product.name}</span>
      </nav>

      {error ? <div className="mb-4"><ErrorBanner message={error} /></div> : null}

      <div className="grid gap-8 lg:grid-cols-2">
        <section>
          <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-card">
            <ProductImg src={gallery[selectedImg] ?? product.imageUrl} alt={product.name} seedKey={product.slug} className="aspect-[4/3] w-full object-cover" />
          </div>
          {gallery.length > 1 ? (
            <div className="mt-3 flex gap-2">
              {gallery.map((url, i) => (
                <button key={i} onClick={() => setSelectedImg(i)} className={`overflow-hidden rounded border-2 ${i === selectedImg ? 'border-brand-600' : 'border-transparent'}`} aria-label={`View image ${i + 1}`}>
                  <ProductImg src={url} alt="" seedKey={`${product.slug}-${i}`} className="h-16 w-20 object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </section>

        <section>
          <p className="text-sm font-medium uppercase tracking-wide text-gray-400">{product.brand}</p>
          <h1 className="mt-1 text-2xl font-bold text-ink">{product.name}</h1>
          <div className="mt-2 flex items-center gap-3">
            <RatingStars rating={product.rating} reviewCount={product.reviewCount} />
            <span className="text-xs text-gray-400">SKU: {product.sku}</span>
          </div>

          <div className="mt-4 flex flex-wrap items-baseline gap-2">
            <span className="text-3xl font-bold text-ink">{formatCurrency(effective)}</span>
            {discounted != null && discounted < price ? (
              <>
                <span className="text-lg text-gray-400 line-through">{formatCurrency(price)}</span>
                {pct ? <span className="rounded bg-brand-50 px-2 py-0.5 text-sm font-semibold text-brand-700">{pct}% off</span> : null}
              </>
            ) : null}
          </div>
          <p className="text-xs text-gray-400">Inclusive of all taxes. Delivery calculated at checkout.</p>

          <p className="mt-4 text-sm leading-relaxed text-gray-600">{product.description}</p>

          <div className="mt-5">
            {outOfStock ? (
              <span className="inline-flex rounded bg-red-100 px-3 py-1 text-sm font-medium text-red-700">Out of stock</span>
            ) : product.stockQuantity <= 10 ? (
              <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-3 py-1 text-sm font-medium text-amber-800">
                <Check className="h-4 w-4" /> Only {product.stockQuantity} left in stock
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded bg-green-100 px-3 py-1 text-sm font-medium text-green-800">
                <Check className="h-4 w-4" /> In stock
              </span>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-md border border-gray-300 bg-white">
              <button className="px-3 py-2 hover:bg-gray-50" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity" disabled={qty <= 1}>
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-10 text-center text-sm font-semibold" aria-live="polite">{qty}</span>
              <button className="px-3 py-2 hover:bg-gray-50" onClick={() => setQty((q) => Math.min(product.stockQuantity || 1, q + 1))} aria-label="Increase quantity">
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <Button onClick={handleAdd} disabled={outOfStock || adding} className="px-6 py-2.5">
              <ShoppingCart className="h-4 w-4" /> {adding ? 'Adding…' : added ? 'Added to cart ✓' : 'Add to Cart'}
            </Button>
            <Button variant="outline" onClick={() => router.push('/cart')} className="py-2.5">Buy now</Button>
          </div>

          <Card className="mt-6 space-y-2.5 p-4 text-sm text-gray-600">
            <p className="flex items-center gap-2"><Truck className="h-4 w-4 text-brand-600" /> {freeDelivery ? 'Free delivery on this order' : 'Free delivery on orders over ₹999 · otherwise ₹49'} · Estimated in 3–5 days</p>
            <p className="flex items-center gap-2"><RotateCcw className="h-4 w-4 text-brand-600" /> Cancellation &amp; refund requests available from My Orders (before shipment)</p>
            <p className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-brand-600" /> Cash on Delivery or clearly-labelled mock online payment</p>
          </Card>

          <div className="mt-6">
            <h2 className="mb-2 text-base font-semibold text-ink">Specifications</h2>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg border border-gray-200 bg-white p-4 text-sm shadow-card">
              <dt className="text-gray-500">Brand</dt><dd>{product.brand}</dd>
              <dt className="text-gray-500">Category</dt><dd>{product.category?.name ?? '—'}</dd>
              <dt className="text-gray-500">SKU</dt><dd>{product.sku}</dd>
              <dt className="text-gray-500">Availability</dt><dd>{outOfStock ? 'Out of stock' : `${product.stockQuantity} units`}</dd>
            </dl>
          </div>
        </section>
      </div>

      <section className="mt-12 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div>
          <h2 className="mb-4 text-xl font-bold text-ink">Customer reviews</h2>
          {product.reviews.length === 0 ? (
            <p className="rounded-lg border border-dashed border-gray-300 bg-white px-4 py-8 text-center text-sm text-gray-500">No approved reviews yet. Be the first to review this product.</p>
          ) : (
            <ul className="space-y-3">
              {product.reviews.map((r) => (
                <li key={r.id} className="rounded-lg border border-gray-200 bg-white p-4 shadow-card">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-ink">{r.user.name}</span>
                    <RatingStars rating={r.rating} />
                  </div>
                  {r.title ? <p className="mt-1 text-sm font-semibold">{r.title}</p> : null}
                  <p className="mt-1 text-sm text-gray-600">{r.body}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <Card className="h-fit p-4">
          <h3 className="font-semibold text-ink">Write a review</h3>
          {user ? (
            <form onSubmit={submitReview} className="mt-3 space-y-3">
              <div>
                <Label htmlFor="review-rating">Rating</Label>
                <Select id="review-rating" value={reviewRating} onChange={(e) => setReviewRating(Number(e.target.value))}>
                  {[5, 4, 3, 2, 1].map((v) => <option key={v} value={v}>{v} star{v > 1 ? 's' : ''}</option>)}
                </Select>
              </div>
              <div>
                <Label htmlFor="review-title">Title (optional)</Label>
                <Input id="review-title" value={reviewTitle} onChange={(e) => setReviewTitle(e.target.value)} placeholder="Good value" maxLength={120} />
              </div>
              <div>
                <Label htmlFor="review-body">Your review</Label>
                <Textarea id="review-body" rows={4} required value={reviewBody} onChange={(e) => setReviewBody(e.target.value)} placeholder="What did you like or dislike?" />
              </div>
              {reviewMsg ? <p className="text-sm text-gray-600">{reviewMsg}</p> : null}
              <Button type="submit" className="w-full">Submit review</Button>
            </form>
          ) : (
            <p className="mt-2 text-sm text-gray-600">
              <Link href={`/login?next=/products/${product.slug}`} className="font-medium text-brand-700 hover:underline">Sign in</Link> to write a review.
            </p>
          )}
        </Card>
      </section>
    </PageShell>
  );
}
