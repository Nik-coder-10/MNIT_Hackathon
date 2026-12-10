'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { PageShell } from '@/components/layout';
import { Button, Card, ErrorBanner, friendlyErrorMessage, Input, Label, PageHeader, PasswordInput, Spinner } from '@/components/ui';
import { useAuth } from '@/components/providers';

function LoginForm() {
  const { login } = useAuth();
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
      const user = await login(email.trim().toLowerCase(), password);
      const next = params.get('next');
      router.push(next && next.startsWith('/') ? next : user.role === 'ADMIN' || user.role === 'SUPPORT_AGENT' ? '/admin' : '/account');
      router.refresh();
    } catch (err) {
      setError(friendlyErrorMessage(err, 'Could not sign in. Please check your details and try again.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell>
      <div className="mx-auto max-w-md">
        <PageHeader title="Sign in" subtitle="Welcome back to Shopverse." />
        <Card className="p-6">
          {error ? <div className="mb-4"><ErrorBanner message={error} /></div> : null}
          <form onSubmit={submit} className="space-y-4">
            <div>
              <Label htmlFor="login-email">Email</Label>
              <Input id="login-email" type="email" required autoComplete="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            <div>
              <Label htmlFor="login-password">Password</Label>
              <PasswordInput id="login-password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" />
            </div>
            <Button type="submit" className="w-full py-2.5" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</Button>
          </form>
          <div className="mt-4 flex items-center justify-between text-sm">
            <Link href="/forgot-password" className="text-brand-700 hover:underline">Forgot password?</Link>
            <Link href="/register" className="text-brand-700 hover:underline">Create account</Link>
          </div>
          <p className="mt-3 text-center text-xs text-gray-400">
            Staff member? <Link href="/admin/login" className="font-medium text-gray-600 hover:text-brand-700 hover:underline">Admin portal sign-in →</Link>
          </p>
          {process.env.NODE_ENV !== 'production' ? (
            <div className="mt-5 rounded-md bg-gray-50 p-3 text-xs leading-relaxed text-gray-500">
              Demo accounts (local dev only) — Admin: admin@shopverse.local / Admin@123 · Support: support@shopverse.local / Support@123 · Customer: customer@shopverse.local / Customer@123
            </div>
          ) : null}
        </Card>
      </div>
    </PageShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <LoginForm />
    </Suspense>
  );
}
