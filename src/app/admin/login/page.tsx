'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import { Button, ErrorBanner, Input, Label, PasswordInput, Spinner, friendlyErrorMessage } from '@/components/ui';
import { useAuth } from '@/components/providers';
import { api, clearSession, storeSession, type SessionUser } from '@/lib/api-client';

/**
 * Dedicated staff sign-in (/admin/login) — deliberately separate from the
 * customer login. Only ADMIN / SUPPORT_AGENT accounts may proceed; customer
 * credentials are signed out again with an explicit message.
 */
function AdminLoginForm() {
  const { refreshUser } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data = await api<{ token: string } & SessionUser>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      if (data.role === 'CUSTOMER') {
        // Discard the just-issued session entirely (cookie + stored token).
        try { await api('/api/auth/logout', { method: 'POST' }); } catch { /* cookie clearing is best-effort */ }
        clearSession();
        setError('This portal is restricted to administrators and support agents. Customer accounts cannot sign in here — please use the customer sign-in instead.');
        return;
      }
      storeSession(data.token, { id: data.id, name: data.name, email: data.email, role: data.role });
      await refreshUser();
      const next = params.get('next');
      router.push(next && next.startsWith('/admin') && next !== '/admin/login' ? next : '/admin');
      router.refresh();
    } catch (err) {
      setError(friendlyErrorMessage(err, 'Could not sign in. Please check your details and try again.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-gray-900 px-4 py-12">
      <div className="w-full max-w-md rounded-xl bg-white p-7 shadow-2xl">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-gray-900 text-amber-400">
            <ShieldAlert className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-ink">Admin Portal</h1>
            <p className="text-xs uppercase tracking-wide text-gray-400">Restricted access · Staff only</p>
          </div>
        </div>

        <p className="mb-5 text-sm text-gray-500">
          Sign in with an administrator or support-agent account. Customer accounts are not permitted here, and
          sign-ins are recorded in the audit log.
        </p>

        {error ? <div className="mb-4"><ErrorBanner message={error} /></div> : null}

        <form onSubmit={submit} className="space-y-4">
          <div>
            <Label htmlFor="admin-email">Staff email</Label>
            <Input id="admin-email" type="email" required autoComplete="username" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@shopverse.local" />
          </div>
          <div>
            <Label htmlFor="admin-password">Password</Label>
            <PasswordInput id="admin-password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your staff password" />
          </div>
          <Button type="submit" variant="dark" className="w-full py-2.5" disabled={busy}>
            {busy ? 'Verifying…' : 'Enter Admin Portal'}
          </Button>
        </form>

        <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4 text-sm">
          <Link href="/forgot-password" className="text-gray-500 hover:text-brand-700 hover:underline">Forgot password?</Link>
          <Link href="/login" className="font-medium text-brand-700 hover:underline">Customer sign in →</Link>
        </div>
      </div>
    </main>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <AdminLoginForm />
    </Suspense>
  );
}
