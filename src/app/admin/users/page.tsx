'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, apiWithMeta } from '@/lib/api-client';
import { formatDate, titleCaseStatus } from '@/lib/format';
import { Badge, Button, ErrorBanner, Input, Label, PageHeader, Select, Spinner, SuccessBanner } from '@/components/ui';
import { useAuth } from '@/components/providers';

interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  isActive: boolean;
  createdAt: string;
  role: { name: string };
  _count?: { orders: number; supportTickets: number };
}

const ROLES = ['CUSTOMER', 'SUPPORT_AGENT', 'ADMIN'] as const;

export default function AdminUsersPage() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const sp = new URLSearchParams({ page: String(page), limit: '15' });
    if (search.trim()) sp.set('search', search.trim());
    try {
      const { data, meta } = await apiWithMeta<AdminUser[]>(`/api/admin/users?${sp.toString()}`);
      setUsers(data);
      setTotalPages(meta?.totalPages ?? 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load users');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    void load();
  }, [load]);

  async function patch(id: string, body: Record<string, unknown>, okMsg: string) {
    setBusyId(id);
    setError('');
    setSuccess('');
    try {
      await api(`/api/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
      setSuccess(okMsg);
      void load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update user');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="User management"
        subtitle="Change roles (Customer / Support Agent / Admin), activate or deactivate accounts. Support agents cannot access this page. All changes are audit-logged."
      />
      {error ? <div className="mb-4"><ErrorBanner message={error} /></div> : null}
      {success ? <div className="mb-4"><SuccessBanner message={success} /></div> : null}

      <div className="mb-4 max-w-sm">
        <Label htmlFor="au-search">Search users</Label>
        <Input
          id="au-search"
          value={search}
          onChange={(e) => { setPage(1); setSearch(e.target.value); }}
          placeholder="Name or email…"
        />
      </div>

      {loading ? (
        <Spinner label="Loading users…" />
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-card">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-gray-100 bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-2.5">User</th>
                  <th className="px-4 py-2.5">Role</th>
                  <th className="px-4 py-2.5">Activity</th>
                  <th className="px-4 py-2.5">Joined</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = me?.id === u.id;
                  return (
                    <tr key={u.id} className="border-b border-gray-50 last:border-0">
                      <td className="px-4 py-2.5">
                        <span className="font-medium text-ink">{u.name}</span>
                        {isSelf ? <span className="ml-1 text-xs text-gray-400">(you)</span> : null}
                        <span className="block text-xs text-gray-400">{u.email}{u.phone ? ` · ${u.phone}` : ''}</span>
                      </td>
                      <td className="px-4 py-2.5">
                        <Select
                          aria-label={`Role for ${u.email}`}
                          value={u.role.name}
                          disabled={busyId === u.id || isSelf}
                          title={isSelf ? 'You cannot change your own role' : undefined}
                          onChange={(e) => void patch(u.id, { role: e.target.value }, `${u.email} is now ${titleCaseStatus(e.target.value)}.`)}
                          className="w-44"
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>{titleCaseStatus(r)}</option>
                          ))}
                        </Select>
                      </td>
                      <td className="px-4 py-2.5 text-gray-600">
                        {u._count?.orders ?? 0} orders · {u._count?.supportTickets ?? 0} tickets
                      </td>
                      <td className="px-4 py-2.5 text-gray-500">{formatDate(u.createdAt)}</td>
                      <td className="px-4 py-2.5">
                        {u.isActive ? <Badge tone="green">Active</Badge> : <Badge tone="red">Deactivated</Badge>}
                      </td>
                      <td className="px-4 py-2.5">
                        <Button
                          variant="outline"
                          disabled={busyId === u.id || isSelf}
                          title={isSelf ? 'You cannot deactivate your own account' : undefined}
                          onClick={() => void patch(u.id, { isActive: !u.isActive }, u.isActive ? `${u.email} deactivated — they can no longer sign in.` : `${u.email} reactivated.`)}
                        >
                          {u.isActive ? 'Deactivate' : 'Reactivate'}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
                {users.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-500">No users match your search.</td></tr>
                ) : null}
              </tbody>
            </table>
          </div>
          {totalPages > 1 ? (
            <div className="mt-4 flex items-center justify-center gap-3">
              <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Previous</Button>
              <span className="text-sm text-gray-600">Page {page} of {totalPages}</span>
              <Button variant="outline" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Next</Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
