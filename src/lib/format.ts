import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Client-safe helpers only (no Node/Prisma imports). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number | string | null | undefined): string {
  const n = Number(value ?? 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number.isFinite(n) ? n : 0);
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(d);
}

export function formatDateOnly(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(d);
}

export function slugify(input: string): string {
  return input.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export function titleCaseStatus(status: string): string {
  return status.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

export function discountPercent(price: number, discounted?: number | null): number | null {
  if (discounted == null || discounted >= price || price <= 0) return null;
  return Math.round(((price - discounted) / price) * 100);
}

export interface ProductLike {
  id: string;
  name: string;
  slug: string;
  sku: string;
  description: string;
  brand: string;
  price: number | string;
  discountedPrice: number | string | null;
  stockQuantity: number;
  imageUrl: string;
  isActive: boolean;
  rating: number | string;
  reviewCount: number;
  category?: { name: string; slug: string } | null;
  images?: { url: string; alt?: string | null }[];
  createdAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: { page: number; limit: number; total: number; totalPages: number };
}

export interface CartItemLike {
  id: string;
  productId: string;
  quantity: number;
  product: ProductLike;
}

export interface CartLike {
  id: string;
  items: CartItemLike[];
  itemCount: number;
  totals: { subtotal: number; discount: number; deliveryFee: number; total: number };
}
