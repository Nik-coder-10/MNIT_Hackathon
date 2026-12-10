'use client';

import { useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api-client';
import { PageShell } from '@/components/layout';
import { Button, Card, ErrorBanner, friendlyErrorMessage, Input, Label, PageHeader, SuccessBanner } from '@/components/ui';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [demoToken, setDemoToken] = useState<string | null>(null);
  const [requested, setRequested] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data = await api<{ demoToken?: string; note?: string }>('/api/auth/password/request', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      setDemoToken(data.demoToken ?? null);
      setRequested(true);
    } catch (err) {
      setError(friendlyErrorMessage(err, 'Could not request a reset. Please try again.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell>
      <div className="mx-auto max-w-md">
        <PageHeader title="Reset your password" subtitle="We will generate a one-time reset token (valid for 1 hour)." />
        <Card className="p-6">
          {error ? <div className="mb-4"><ErrorBanner message={error} /></div> : null}
          {demoToken ? (
            <div className="space-y-3">
              <SuccessBanner message="No email provider is configured in this demo, so your token is shown here. In production this would be emailed." />
              <p className="break-all rounded bg-gray-50 p-3 font-mono text-xs">{demoToken}</p>
              <Link href={`/reset-password?token=${encodeURIComponent(demoToken)}`} className="block text-center text-sm font-medium text-brand-700 hover:underline">
                Continue to reset password →
              </Link>
            </div>
          ) : requested ? (
            <div className="space-y-3">
              <SuccessBanner message="If an account exists for that email, a password reset token has been generated." />
              <p className="text-sm text-gray-600">
                This deployment does not email reset tokens automatically. If you are the account owner and
                still have access, you can ask support for help from{' '}
                <Link href="/account/support" className="font-medium text-brand-700 hover:underline">Customer Support</Link>{' '}
                after signing in, or contact the store administrator.
              </p>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <div>
                <Label htmlFor="fp-email">Account email</Label>
                <Input id="fp-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              </div>
              <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Generating token…' : 'Request reset token'}</Button>
            </form>
          )}
          <p className="mt-4 text-center text-sm">
            <Link href="/login" className="text-brand-700 hover:underline">Back to sign in</Link>
          </p>
        </Card>
      </div>
    </PageShell>
  );
}
