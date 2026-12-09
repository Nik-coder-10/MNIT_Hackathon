'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { api, apiWithMeta } from '@/lib/api-client';
import { formatCurrency, type ProductLike } from '@/lib/format';
import { Badge, Button, Card, ErrorBanner, Input, Label, PageHeader, Select, Spinner, SuccessBanner } from '@/components/ui';
import { useAuth } from '@/components/providers';

interface Category { id: string; name: string; slug: string }

const emptyForm = { name: '', sku: '', description: '', categoryId: '', brand: '', price: '', discountedPrice: '', stockQuantity: '', imageUrl: '', isActive: true };

export default function AdminProductsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const [products, setProducts] = useState<ProductLike[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(async () => {
    try {
      const sp = new URLSearchParams({ page: String(page), limit: '15' });
      if (search.trim()) sp.set('search', search.trim());
      const { data, meta } = await apiWithMeta<ProductLike[]>(`/api/admin/products?${sp.toString()}`);
      setProducts(data);
      setTotalPages(meta?.totalPages ?? 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load products');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    void load();
    api<Category[]>('/api/categories').then(setCategories).catch(() => setCategories([]));
  }, [load]);

  function startEdit(p: ProductLike) {
    setEditingId(p.id);
    setShowForm(true);
    setForm({
      name: p.name, sku: p.sku, description: p.description,
      categoryId: p.category?.slug ? categories.find((c) => c.slug === p.category?.slug)?.id ?? '' : '',
      brand: p.brand, price: String(p.price), discountedPrice: p.discountedPrice == null ? '' : String(p.discountedPrice),
      stockQuantity: String(p.stockQuantity), imageUrl: p.imageUrl, isActive: p.isActive,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSuccess('');
    const payload = {
      name: form.name, sku: form.sku, description: form.description, categoryId: form.categoryId,
      brand: form.brand, price: Number(form.price),
      discountedPrice: form.discountedPrice === '' ? null : Number(form.discountedPrice),
      stockQuantity: Number(form.stockQuantity), imageUrl: form.imageUrl, isActive: form.isActive,
    };
    try {
      if (editingId) {
        await api(`/api/admin/products/${editingId}`, { method: 'PATCH', body: JSON.stringify(payload) });
        setSuccess('Product updated.');
      } else {
        await api('/api/admin/products', { method: 'POST', body: JSON.stringify(payload) });
        setSuccess('Product created.');
      }
      setForm(emptyForm);
      setEditingId(null);
      setShowForm(false);
      void load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save product');
    } finally {
      setBusy(false);
    }
  }

  async function deactivate(p: ProductLike) {
    if (!window.confirm(`Deactivate "${p.name}"? It will disappear from the store but past orders stay intact.`)) return;
    try {
      await api(`/api/admin/products/${p.id}`, { method: 'DELETE' });
      setSuccess(`"${p.name}" deactivated.`);
      void load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not deactivate product');
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageHeader title="Products" subtitle="Create, edit, restock or deactivate catalogue items." />
        {isAdmin ? (
          <Button onClick={() => { setShowForm((v) => !v); setEditingId(null); setForm(emptyForm); }}>
            <Plus className="h-4 w-4" /> New product
          </Button>
        ) : null}
      </div>

      {error ? <div className="mb-4"><ErrorBanner message={error} /></div> : null}
      {success ? <div className="mb-4"><SuccessBanner message={success} /></div> : null}
      {!isAdmin ? <p className="mb-4 rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-800">Support agents can view products. Only admins can create or edit them.</p> : null}

      {isAdmin && showForm ? (
        <Card className="mb-6 p-5">
          <h2 className="font-semibold text-ink">{editingId ? 'Edit product' : 'Add product'}</h2>
          <form onSubmit={submit} className="mt-3 grid gap-3 sm:grid-cols-2">
            <div><Label htmlFor="ap-name">Name *</Label><Input id="ap-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><Label htmlFor="ap-sku">SKU *</Label><Input id="ap-sku" required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} /></div>
            <div><Label htmlFor="ap-brand">Brand *</Label><Input id="ap-brand" required value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} /></div>
            <div>
              <Label htmlFor="ap-cat">Category *</Label>
              <Select id="ap-cat" required value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                <option value="">Select category</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>
            <div><Label htmlFor="ap-price">Price ₹ *</Label><Input id="ap-price" type="number" min="0" step="0.01" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
            <div><Label htmlFor="ap-disc">Discounted price ₹</Label><Input id="ap-disc" type="number" min="0" step="0.01" value={form.discountedPrice} onChange={(e) => setForm({ ...form, discountedPrice: e.target.value })} placeholder="Leave empty for none" /></div>
            <div><Label htmlFor="ap-stock">Stock quantity *</Label><Input id="ap-stock" type="number" min="0" step="1" required value={form.stockQuantity} onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })} /></div>
            <div><Label htmlFor="ap-img">Image URL *</Label><Input id="ap-img" type="url" required value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://…" /></div>
            <div className="sm:col-span-2"><Label htmlFor="ap-desc">Description *</Label><textarea id="ap-desc" required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand-500" /></div>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="accent-brand-600" /> Active (visible in store)
            </label>
            <div className="flex gap-2 sm:col-span-2">
              <Button type="submit" disabled={busy}>{busy ? 'Saving…' : editingId ? 'Save changes' : 'Create product'}</Button>
              <Button type="button" variant="outline" onClick={() => { setShowForm(false); setEditingId(null); setForm(emptyForm); }}>Cancel</Button>
            </div>
          </form>
        </Card>
      ) : null}

      <div className="mb-4 max-w-sm">
        <Label htmlFor="ap-search">Search products</Label>
        <Input id="ap-search" value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} placeholder="Name, SKU or brand…" />
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-card">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-gray-100 bg-gray-50 text-xs uppercase text-gray-500">
                <tr><th className="px-4 py-2.5">Product</th><th className="px-4 py-2.5">Category</th><th className="px-4 py-2.5">Price</th><th className="px-4 py-2.5">Stock</th><th className="px-4 py-2.5">Status</th><th className="px-4 py-2.5">Actions</th></tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className="border-b border-gray-50 last:border-0">
                    <td className="px-4 py-2.5"><span className="font-medium text-ink">{p.name}</span><span className="block text-xs text-gray-400">{p.sku} · {p.brand}</span></td>
                    <td className="px-4 py-2.5">{p.category?.name ?? '—'}</td>
                    <td className="px-4 py-2.5">{formatCurrency(p.discountedPrice ?? p.price)}</td>
                    <td className="px-4 py-2.5">{p.stockQuantity}</td>
                    <td className="px-4 py-2.5">{p.isActive ? <Badge tone="green">Active</Badge> : <Badge tone="red">Inactive</Badge>}</td>
                    <td className="px-4 py-2.5">
                      {isAdmin ? (
                        <span className="flex gap-2">
                          <button className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline" onClick={() => startEdit(p)}><Pencil className="h-3.5 w-3.5" /> Edit</button>
                          {p.isActive ? <button className="font-medium text-red-600 hover:underline" onClick={() => void deactivate(p)}>Deactivate</button> : null}
                        </span>
                      ) : <span className="text-gray-400">—</span>}
                    </td>
                  </tr>
                ))}
                {products.length === 0 ? <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-500">No products found.</td></tr> : null}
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
