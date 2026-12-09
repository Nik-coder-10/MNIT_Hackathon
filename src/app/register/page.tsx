'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PageShell } from '@/components/layout';
import { Button, Card, ErrorBanner, Input, Label, PageHeader } from '@/components/ui';
import { useAuth } from '@/components/providers';

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await register(name.trim(), email.trim().toLowerCase(), password, phone.trim() || undefined);
      router.push('/account');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create account');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell>
      <div className="mx-auto max-w-md">
        <PageHeader title="Create your account" subtitle="Save addresses, keep your cart and track orders." />
        <Card className="p-6">
          {error ? <div className="mb-4"><ErrorBanner message={error} /></div> : null}
          <form onSubmit={submit} className="space-y-4">
            <div>
              <Label htmlFor="reg-name">Full name</Label>
              <Input id="reg-name" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
            </div>
            <div>
              <Label htmlFor="reg-email">Email</Label>
              <Input id="reg-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            <div>
              <Label htmlFor="reg-phone">Phone (optional)</Label>
              <Input id="reg-phone" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="9876543210" />
            </div>
            <div>
              <Label htmlFor="reg-password">Password</Label>
              <Input id="reg-password" type="password" required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="8+ characters, with a letter and a number" />
            </div>
            <Button type="submit" className="w-full py-2.5" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</Button>
          </form>
          <p className="mt-4 text-center text-sm text-gray-500">
            Already have an account? <Link href="/login" className="font-medium text-brand-700 hover:underline">Sign in</Link>
          </p>
        </Card>
      </div>
    </PageShell>
  );
}
