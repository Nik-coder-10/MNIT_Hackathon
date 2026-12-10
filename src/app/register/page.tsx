'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PageShell } from '@/components/layout';
import { Button, Card, ErrorBanner, friendlyErrorMessage, Input, Label, PageHeader, PasswordInput } from '@/components/ui';
import { useAuth } from '@/components/providers';

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await register(name.trim(), email.trim().toLowerCase(), password, phone.trim() || undefined);
      router.push('/account');
      router.refresh();
    } catch (err) {
      setError(friendlyErrorMessage(err, 'Could not create your account. Please try again.'));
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
              <PasswordInput id="reg-password" required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Create a password" />
              <p className="mt-1 text-xs text-gray-400">At least 8 characters, including a letter and a number.</p>
            </div>
            <div>
              <Label htmlFor="reg-confirm">Confirm password</Label>
              <PasswordInput id="reg-confirm" required autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Repeat your password" />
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
