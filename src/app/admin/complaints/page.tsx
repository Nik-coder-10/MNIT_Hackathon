'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { api, apiWithMeta } from '@/lib/api-client';
import { formatDate, titleCaseStatus } from '@/lib/format';
import { Badge, Button, ErrorBanner, Input, Label, PageHeader, Select, Spinner, SuccessBanner, statusTone } from '@/components/ui';

interface Complaint {
  id: string;
  complaintNumber: string;
  category: string;
  description: string;
  status: string;
  orderId?: string | null;
  assignedToId?: string | null;
  user?: { name: string; email: string } | null;
  assignedTo?: { name: string; email: string } | null;
  order?: { orderNumber: string } | null;
  adminNote?: string | null;
  createdAt: string;
}

interface Staff { id: string; name: string; email: string; role: { name: string } }

const STATUSES = ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

function ComplaintsContent() {
  const params = useSearchParams();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState(params.get('status') ?? '');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [drafts, setDrafts] = useState<Record<string, { status: string; note: string; assignee: string }>>({});

  const load = useCallback(async () => {
    const sp = new URLSearchParams({ limit: '50' });
    if (filter) sp.set('status', filter);
    try {
      const { data } = await apiWithMeta<Complaint[]>(`/api/admin/complaints?${sp.toString()}`);
      setComplaints(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load complaints');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void load();
    api<Staff[]>('/api/admin/staff').then(setStaff).catch(() => setStaff([]));
  }, [load]);

  async function updateStatus(c: Complaint) {
    const d = drafts[c.id] ?? { status: c.status, note: '', assignee: c.assignedToId ?? '' };
    setError(''); setSuccess('');
    try {
      await api(`/api/admin/complaints/${c.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: d.status, note: d.note || undefined }) });
      setSuccess(`Complaint ${c.complaintNumber} updated to ${titleCaseStatus(d.status)}.`);
      void load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update complaint');
    }
  }

  async function assign(c: Complaint) {
    const d = drafts[c.id] ?? { status: c.status, note: '', assignee: c.assignedToId ?? '' };
    setError(''); setSuccess('');
    try {
      await api(`/api/admin/complaints/${c.id}/assign`, { method: 'PATCH', body: JSON.stringify({ assignedToId: d.assignee || null }) });
      setSuccess(`Complaint ${c.complaintNumber} assignment updated.`);
      void load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not assign complaint');
    }
  }

  return (
    <div>
      <PageHeader title="Complaint management" subtitle="Assign complaints, update statuses and leave internal remarks." />
      <div className="mb-4 max-w-xs">
        <Label htmlFor="ac-filter">Filter by status</Label>
        <Select id="ac-filter" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{titleCaseStatus(s)}</option>)}
        </Select>
      </div>
      {error ? <div className="mb-4"><ErrorBanner message={error} /></div> : null}
      {success ? <div className="mb-4"><SuccessBanner message={success} /></div> : null}

      {loading ? (
        <Spinner label="Loading complaints…" />
      ) : complaints.length === 0 ? (
        <p className="rounded-lg border border-dashed border-gray-300 bg-white px-4 py-10 text-center text-sm text-gray-500">No complaints match this filter.</p>
      ) : (
        <ul className="space-y-3">
          {complaints.map((c) => {
            const d = drafts[c.id] ?? { status: c.status, note: '', assignee: c.assignedToId ?? '' };
            return (
              <li key={c.id} className="rounded-lg border border-gray-200 bg-white p-4 shadow-card">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-ink">{c.complaintNumber} · {titleCaseStatus(c.category)} <Badge tone={statusTone(c.status)}>{titleCaseStatus(c.status)}</Badge></p>
                  <span className="text-xs text-gray-400">{formatDate(c.createdAt)}</span>
                </div>
                <p className="mt-1 text-sm text-gray-600">{c.description}</p>
                <p className="mt-1 text-xs text-gray-400">
                  {c.user ? `${c.user.name} (${c.user.email})` : 'Customer'}
                  {c.order ? <> · Order <Link href={`/admin/orders/${c.orderId}`} className="text-brand-700 hover:underline">{c.order.orderNumber}</Link></> : null}
                  {c.assignedTo ? <> · Assigned to {c.assignedTo.name}</> : null}
                </p>
                {c.adminNote ? <p className="mt-1 text-xs text-gray-400">Internal remark: {c.adminNote}</p> : null}

                <div className="mt-3 grid gap-2 border-t border-gray-100 pt-3 sm:grid-cols-[170px_1fr_auto] sm:items-end">
                  <div>
                    <Label htmlFor={`ac-status-${c.id}`}>Status</Label>
                    <Select id={`ac-status-${c.id}`} value={d.status} onChange={(e) => setDrafts((prev) => ({ ...prev, [c.id]: { ...d, status: e.target.value } }))}>
                      {STATUSES.map((s) => <option key={s} value={s}>{titleCaseStatus(s)}</option>)}
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor={`ac-note-${c.id}`}>Remark for customer/internal</Label>
                    <Input id={`ac-note-${c.id}`} value={d.note} onChange={(e) => setDrafts((prev) => ({ ...prev, [c.id]: { ...d, note: e.target.value } }))} placeholder="We are investigating…" />
                  </div>
                  <Button onClick={() => void updateStatus(c)}>Update status</Button>
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
                  <div>
                    <Label htmlFor={`ac-assign-${c.id}`}>Assign to team member</Label>
                    <Select id={`ac-assign-${c.id}`} value={d.assignee} onChange={(e) => setDrafts((prev) => ({ ...prev, [c.id]: { ...d, assignee: e.target.value } }))}>
                      <option value="">Unassigned</option>
                      {staff.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.role.name})</option>)}
                    </Select>
                  </div>
                  <Button variant="outline" onClick={() => void assign(c)}>Assign</Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function AdminComplaintsPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <ComplaintsContent />
    </Suspense>
  );
}
