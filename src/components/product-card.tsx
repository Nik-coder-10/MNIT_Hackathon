'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ShoppingCart, Star } from 'lucide-react';
import { discountPercent, formatCurrency, type ProductLike } from '@/lib/format';
import { useCart } from './providers';
import { Button } from './ui';

export function ProductImg({
  src,
  alt,
  seedKey,
  className,
}: {
  src: string;
  alt: string;
  seedKey: string;
  className?: string;
}) {
  const [current, setCurrent] = useState(src);
  return (
    // Plain <img>: seeded URLs are external; onError falls back to a deterministic placeholder.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={current}
      alt={alt}
      loading="lazy"
      className={className}
      onError={() => {
        const fallback = `https://picsum.photos/seed/${encodeURIComponent(seedKey)}/800/600`;
        if (current !== fallback) setCurrent(fallback);
      }}
    />
  );
}

export function RatingStars({ rating, reviewCount }: { rating: number | string; reviewCount?: number }) {
  const value = Number(rating) || 0;
  return (
    <span className="inline-flex items-center gap-1 text-xs text-gray-600" aria-label={`Rated ${value} out of 5`}>
      <span className="flex items-center text-amber-500" aria-hidden>
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} className={`h-3.5 w-3.5 ${i <= Math.round(value) ? 'fill-amber-500' : 'fill-gray-200 text-gray-200'}`} />
        ))}
      </span>
      <span className="font-medium">{value.toFixed(1)}</span>
      {reviewCount !== undefined ? <span>({reviewCount})</span> : null}
    </span>
  );
}

export function ProductCard({ product }: { product: ProductLike }) {
  const { addToCart } = useCart();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const price = Number(product.price);
  const discounted = product.discountedPrice == null ? null : Number(product.discountedPrice);
  const pct = discountPercent(price, discounted);
  const outOfStock = product.stockQuantity <= 0;

  async function handleAdd() {
    setAdding(true);
    try {
      await addToCart(product.id, 1);
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    } catch {
      setAdded(false);
    } finally {
      setAdding(false);
    }
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-card transition-shadow hover:shadow-card-hover">
      <Link href={`/products/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-gray-50" aria-label={product.name}>
        <ProductImg src={product.imageUrl} alt={product.name} seedKey={product.slug} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
        {pct ? (
          <span className="absolute left-2 top-2 rounded bg-brand-600 px-2 py-0.5 text-xs font-semibold text-white">{pct}% OFF</span>
        ) : null}
        {outOfStock ? (
          <span className="absolute inset-x-0 bottom-0 bg-gray-900/70 py-1 text-center text-xs font-medium text-white">Out of stock</span>
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="text-xs uppercase tracking-wide text-gray-400">{product.category?.name ?? product.brand}</p>
        <Link href={`/products/${product.slug}`} className="line-clamp-2 min-h-10 text-sm font-medium text-ink hover:text-brand-700">
          {product.name}
        </Link>
        <RatingStars rating={product.rating} reviewCount={product.reviewCount} />
        <div className="mt-auto pt-1">
          <span className="text-base font-bold text-ink">{formatCurrency(discounted ?? price)}</span>{' '}
          {discounted != null && discounted < price ? (
            <span className="text-xs text-gray-400 line-through">{formatCurrency(price)}</span>
          ) : null}
        </div>
        <div className="mt-2 flex gap-2">
          <Button className="flex-1 px-3" disabled={outOfStock || adding} onClick={handleAdd} aria-label={`Add ${product.name} to cart`}>
            <ShoppingCart className="h-4 w-4" /> {added ? 'Added ✓' : adding ? 'Adding…' : 'Add to Cart'}
          </Button>
          <Link
            href={`/products/${product.slug}`}
            className="inline-flex items-center justify-center rounded-md border border-gray-300 px-3 text-sm font-medium text-ink hover:bg-gray-50"
          >
            Details
          </Link>
        </div>
      </div>
    </article>
  );
}
