'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api-client';
import { PageShell } from '@/components/layout';
import { Button, Card, ErrorBanner, friendlyErrorMessage, Input, Label, PageHeader, PasswordInput, Spinner, SuccessBanner } from '@/components/ui';

function ResetForm() {
  const params = useSearchParams();
  const router = useRouter();
  const [token, setToken] = useState(params.get('token') ?? '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }
    setError('');
    setBusy(true);
    try {
      await api('/api/auth/password/reset', { method: 'POST', body: JSON.stringify({ token: token.trim(), password }) });
      setDone(true);
      setTimeout(() => router.push('/login'), 1200);
    } catch (err) {
      setError(friendlyErrorMessage(err, 'Could not reset your password. Please try again.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell>
      <div className="mx-auto max-w-md">
        <PageHeader title="Set a new password" />
        <Card className="p-6">
          {error ? <div className="mb-4"><ErrorBanner message={error} /></div> : null}
          {done ? (
            <SuccessBanner message="Password reset successfully. Redirecting to sign in…" />
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <div>
                <Label htmlFor="rp-token">Reset token</Label>
                <Input id="rp-token" required value={token} onChange={(e) => setToken(e.target.value)} className="font-mono text-xs" />
              </div>
              <div>
                <Label htmlFor="rp-password">New password</Label>
                <PasswordInput id="rp-password" required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="8+ characters, letter + number" />
              </div>
              <div>
                <Label htmlFor="rp-confirm">Confirm new password</Label>
                <PasswordInput id="rp-confirm" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat your new password" />
              </div>
              <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Resetting…' : 'Reset password'}</Button>
            </form>
          )}
          <p className="mt-4 text-center text-sm"><Link href="/login" className="text-brand-700 hover:underline">Back to sign in</Link></p>
        </Card>
      </div>
    </PageShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <ResetForm />
    </Suspense>
  );
}
