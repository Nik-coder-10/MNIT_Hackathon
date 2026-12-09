'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api-client';
import { formatDate } from '@/lib/format';
import { Badge, Button, ErrorBanner, PageHeader, Spinner, SuccessBanner } from '@/components/ui';
import { RatingStars } from '@/components/product-card';
import { useAuth } from '@/components/providers';

interface Review {
  id: string;
  rating: number;
  title?: string | null;
  body: string;
  isApproved: boolean;
  createdAt: string;
  user: { name: string };
  product: { name: string };
}

export default function AdminReviewsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = useCallback(async () => {
    try {
      setReviews(await api<Review[]>('/api/admin/reviews'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load reviews');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggle(r: Review) {
    setError('');
    setSuccess('');
    try {
      await api(`/api/admin/reviews/${r.id}`, { method: 'PATCH', body: JSON.stringify({ isApproved: !r.isApproved }) });
      setSuccess(`Review ${r.isApproved ? 'hidden' : 'approved'} for ${r.product.name}.`);
      void load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update review');
    }
  }

  return (
    <div>
      <PageHeader title="Review moderation" subtitle="Approve customer reviews so they appear on product pages." />
      {error ? <div className="mb-4"><ErrorBanner message={error} /></div> : null}
      {success ? <div className="mb-4"><SuccessBanner message={success} /></div> : null}
      {!isAdmin ? <p className="mb-4 rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-800">Only admins can approve or hide reviews.</p> : null}

      {loading ? (
        <Spinner label="Loading reviews…" />
      ) : reviews.length === 0 ? (
        <p className="rounded-lg border border-dashed border-gray-300 bg-white px-4 py-10 text-center text-sm text-gray-500">No reviews yet.</p>
      ) : (
        <ul className="space-y-3">
          {reviews.map((r) => (
            <li key={r.id} className="rounded-lg border border-gray-200 bg-white p-4 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium text-ink">{r.product.name} <span className="text-sm font-normal text-gray-500">· by {r.user.name}</span></p>
                <span className="flex items-center gap-2">
                  <RatingStars rating={r.rating} />
                  <Badge tone={r.isApproved ? 'green' : 'amber'}>{r.isApproved ? 'Approved' : 'Pending'}</Badge>
                </span>
              </div>
              {r.title ? <p className="mt-1 text-sm font-semibold">{r.title}</p> : null}
              <p className="mt-1 text-sm text-gray-600">{r.body}</p>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-xs text-gray-400">{formatDate(r.createdAt)}</span>
                {isAdmin ? <Button variant="outline" onClick={() => void toggle(r)}>{r.isApproved ? 'Hide review' : 'Approve review'}</Button> : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
